"use server"

import { after } from "next/server"

import config from "@payload-config"
import { getPayload } from "payload"
import { Resend } from "resend"
import { z } from "zod"

import { TalentInquiryNotification } from "@/emails/talent-inquiry-notification"
import { getCachedSiteSettings } from "@/lib/data"
import { verifyEmailWithUserCheck } from "@/lib/email/usercheck"
import { buildIdentity } from "@/lib/site-identity"
import { verifyTurnstileToken } from "@/lib/turnstile"

export type TalentInquiryResult = { ok: boolean; error?: string }

const emailSchema = z.string().trim().email()
const MAX_FILE_SIZE = 4 * 1024 * 1024

// react-doctor-disable-next-line server-auth-actions -- Public talent inquiry form; inputs are validated and its Payload form is resolved server-side by fixed slug.
export async function submitTalentInquiry(formData: FormData): Promise<TalentInquiryResult> {
  if (!(await verifyTurnstileToken(formData.get("cf-turnstile-response"), "talent_inquiry"))) {
    return { ok: false, error: "Security verification failed. Please complete the challenge and try again." }
  }

  const emailInput = formData.get("email")
  const pitch = formData.get("pitch")
  const jdFile = formData.get("jdFile")

  if (typeof emailInput !== "string") {
    return { ok: false, error: "Invalid submission data." }
  }

  const parsedEmail = emailSchema.safeParse(emailInput)
  if (!parsedEmail.success) return { ok: false, error: "Enter a valid email address." }
  const email = parsedEmail.data

  const verificationError = await verifyEmailWithUserCheck(email)
  if (verificationError) return { ok: false, error: verificationError }

  const pitchText = typeof pitch === "string" ? pitch.trim() : ""
  const file = jdFile instanceof File && jdFile.size > 0 ? jdFile : null
  if (file && file.size > MAX_FILE_SIZE) {
    return { ok: false, error: "File must be under 4 MB." }
  }
  if (file && !/\.(pdf|docx?)$/i.test(file.name)) {
    return { ok: false, error: "File must be a PDF or Word document." }
  }
  if (pitchText.length > 2000) return { ok: false, error: "Message must be under 2000 characters." }

  const settings = await getCachedSiteSettings().catch(() => null)
  const identity = buildIdentity(settings)

  try {
    const payload = await getPayload({ config })

    const formResult = await payload.find({
      collection: "forms",
      where: { slug: { equals: "talent-inquiry" } },
      limit: 1,
      depth: 0,
    })
    const form = formResult.docs[0]
    if (!form || form.enabled === false) {
      return { ok: false, error: "This form is not accepting submissions." }
    }

    await payload.create({
      collection: "form-submissions",
      data: {
        form: form.id,
        submissionData: [
          { field: "email", value: email },
          { field: "pitch", value: pitchText },
        ],
      },
    })

    if (!process.env.RESEND_API_KEY) {
      after(() => console.warn("[talent-inquiry] RESEND_API_KEY not set — skipping email"))
      return { ok: true }
    }

    const resend = new Resend(process.env.RESEND_API_KEY)
    const from = process.env.RESEND_FROM ?? `Rishabh Kumar <hello@thefalcon.dev>`
    const to = process.env.RESEND_TO ?? identity.email

    let attachments: { filename: string; content: Buffer }[] | undefined
    if (file) {
      const buffer = Buffer.from(await file.arrayBuffer())
      attachments = [{ filename: file.name, content: buffer }]
    }

    const { error } = await resend.emails.send({
      from,
      to,
      subject: "[thefalcon.dev] New talent inquiry",
      react: TalentInquiryNotification({
        email,
        pitchText,
        fileName: file?.name ?? null,
      }),
      attachments,
    })
    // The attachment exists only in this email, so a rejected send must reach the visitor.
    if (error) throw new Error(error.message)

    return { ok: true }
  } catch (err) {
    console.error("[talent-inquiry] Error:", err)
    return { ok: false, error: "Failed to send. Please email me directly." }
  }
}
