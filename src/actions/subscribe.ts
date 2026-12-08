"use server"

import { after } from "next/server"

import { Resend } from "resend"
import { z } from "zod"

import { verifyTurnstileToken } from "@/lib/turnstile"
import { verifyEmailWithBounceless } from "@/lib/email/bounceless"

const schema = z.object({
  email: z.email(),
})

export type SubscribeResult = { ok: boolean; error?: string }

// react-doctor-disable-next-line server-auth-actions -- Public newsletter signup; validates the email before calling Resend.
export async function subscribe(data: unknown, turnstileToken: unknown): Promise<SubscribeResult> {
  const parsed = schema.safeParse(data)
  if (!parsed.success) return { ok: false, error: "Enter a valid email address." }

  if (!(await verifyTurnstileToken(turnstileToken, "newsletter"))) {
    return { ok: false, error: "Security verification failed. Please complete the challenge and try again." }
  }

  const { email } = parsed.data

  const verification = await verifyEmailWithBounceless(email)
  if (verification === "not-deliverable") {
    return { ok: false, error: "This email address could not be confirmed as deliverable. Please check it or try another address." }
  }
  if (verification === "unavailable" && process.env.BOUNCELESS_API_KEY) {
    return { ok: false, error: "Email verification is temporarily unavailable. Please try again shortly." }
  }

  if (!process.env.RESEND_API_KEY || !process.env.RESEND_SEGMENT_ID) {
    after(() => console.warn("[subscribe] RESEND_API_KEY or RESEND_SEGMENT_ID not configured"))
    return { ok: false, error: "Subscription unavailable right now." }
  }

  const resend = new Resend(process.env.RESEND_API_KEY)

  try {
    await resend.contacts.create({
      email,
      audienceId: process.env.RESEND_SEGMENT_ID,
      unsubscribed: false,
    })
    return { ok: true }
  } catch (err) {
    console.error("[subscribe] Resend error:", err)
    return { ok: false, error: "Failed to subscribe. Please try again." }
  }
}
