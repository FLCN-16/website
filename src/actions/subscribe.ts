"use server"

import { after } from "next/server"

import { Resend } from "resend"
import { z } from "zod"

import { verifyEmailWithUserCheck } from "@/lib/email/usercheck"
import { verifyTurnstileToken } from "@/lib/turnstile"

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

  const verificationError = await verifyEmailWithUserCheck(email)
  if (verificationError) return { ok: false, error: verificationError }

  if (!process.env.RESEND_API_KEY || !process.env.RESEND_SEGMENT_ID) {
    after(() => console.warn("[subscribe] RESEND_API_KEY or RESEND_SEGMENT_ID not configured"))
    return { ok: false, error: "Subscription unavailable right now." }
  }

  const resend = new Resend(process.env.RESEND_API_KEY)

  try {
    const { error } = await resend.contacts.create({
      email,
      audienceId: process.env.RESEND_SEGMENT_ID,
      unsubscribed: false,
    })
    if (error) throw new Error(error.message)
    return { ok: true }
  } catch (err) {
    console.error("[subscribe] Resend error:", err)
    return { ok: false, error: "Failed to subscribe. Please try again." }
  }
}
