import { randomUUID } from "node:crypto"

type BouncelessResponse = {
  presend?: {
    status?: string
    decision?: string | null
  }
}

export type EmailVerificationResult = "deliverable" | "not-deliverable" | "unavailable"

/** Verify an address before adding it to an email list. */
export async function verifyEmailWithBounceless(email: string): Promise<EmailVerificationResult> {
  const apiKey = process.env.BOUNCELESS_API_KEY
  if (!apiKey) return "unavailable"

  try {
    const response = await fetch("https://api.bounceless.io/v1/verify", {
      method: "POST",
      headers: {
        "X-Api-Key": apiKey,
        "Idempotency-Key": randomUUID(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(10_000),
    })

    if (!response.ok) return "unavailable"

    const result = (await response.json()) as BouncelessResponse
    if (result.presend?.status !== "completed") return "unavailable"

    return result.presend.decision === "send" || result.presend.decision === "send_with_caution"
      ? "deliverable"
      : "not-deliverable"
  } catch {
    return "unavailable"
  }
}
