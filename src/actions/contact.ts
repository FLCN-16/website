"use server"

import { after } from "next/server"

import config from "@payload-config"
import { getPayload } from "payload"
import { Resend } from "resend"

import { ContactConfirmation } from "@/emails/contact-confirmation"
import { ContactNotification } from "@/emails/contact-notification"
import { getCachedSiteSettings } from "@/lib/data"
import { contactSchema } from "@/lib/schemas/contact"
import { buildIdentity } from "@/lib/site-identity"
import { verifyEmailWithBounceless } from "@/lib/email/bounceless"
import { verifyTurnstileToken } from "@/lib/turnstile"

export type ContactResult = { ok: boolean; error?: string }

// react-doctor-disable-next-line server-auth-actions -- Public contact form; validated input and honeypot are intentional.
export async function submitContact(data: unknown, turnstileToken: unknown): Promise<ContactResult> {
  const parsed = contactSchema.safeParse(data)

  if (!parsed.success) {
    return { ok: false, error: "Invalid form data. Please check your inputs." }
  }

  if (!(await verifyTurnstileToken(turnstileToken, "contact"))) {
    return { ok: false, error: "Security verification failed. Please complete the challenge and try again." }
  }

  const { name, email, inquiry, message, _honeypot } = parsed.data

  // Silently succeed to fool bots
  if (_honeypot) return { ok: true }

  const verification = await verifyEmailWithBounceless(email)
  if (verification === "not-deliverable") {
    return { ok: false, error: "This email address could not be confirmed as deliverable. Please check it or try another address." }
  }
  if (verification === "unavailable" && process.env.BOUNCELESS_API_KEY) {
    return { ok: false, error: "Email verification is temporarily unavailable. Please try again shortly." }
  }

  const settings = await getCachedSiteSettings().catch(() => null)
  const identity = buildIdentity(settings)

  try {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: "forms",
      where: { slug: { equals: "contact" } },
      limit: 1,
    })
    if (docs[0]) {
      await payload.create({
        collection: "form-submissions",
        data: {
          form: docs[0].id,
          submissionData: [
            { field: "name", value: name },
            { field: "email", value: email },
            { field: "inquiry", value: inquiry },
            { field: "message", value: message },
          ],
        },
      })
    }
  } catch (err) {
    console.error("[contact] Failed to save submission to Payload:", err)
  }

  if (!process.env.RESEND_API_KEY) {
    after(() => console.warn("[contact] RESEND_API_KEY not configured — skipping email send"))
    return { ok: true }
  }

  const resend = new Resend(process.env.RESEND_API_KEY)
  const from = process.env.RESEND_FROM ?? `Rishabh Kumar <hello@thefalcon.dev>`
  const ownerEmail = process.env.RESEND_TO ?? identity.email
  const inquiryLabel = inquiry.charAt(0).toUpperCase() + inquiry.slice(1)

  try {
    await Promise.all([
      resend.emails.send({
        from,
        to: ownerEmail,
        subject: `[thefalcon.dev] New ${inquiryLabel} inquiry from ${name}`,
        react: ContactNotification({
          name,
          email,
          inquiry: inquiryLabel,
          message,
        }),
      }),
      resend.emails.send({
        from,
        to: email,
        subject: "Got your message — Rishabh Kumar",
        react: ContactConfirmation({ name }),
      }),
    ])

    return { ok: true }
  } catch (err) {
    console.error("[contact] Resend error:", err)
    return {
      ok: false,
      error: "Failed to send message. Please try again or email me directly.",
    }
  }
}
