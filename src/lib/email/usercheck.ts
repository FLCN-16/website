type UserCheckResponse = {
  disposable?: unknown
  mx?: unknown
  spam?: unknown
}

export type EmailVerificationResult = "accepted" | "rejected" | "unavailable"

export const USERCHECK_REJECTION_MESSAGE = "This email address can't be used to sign up. Please use a different one."

/** Check an address once per form submission. API outages fail open and never block the form. */
export async function verifyEmailWithUserCheck(email: string): Promise<EmailVerificationResult> {
  const apiKey = process.env.USERCHECK_API_KEY?.trim()
  if (!apiKey) {
    console.warn("[usercheck] USERCHECK_API_KEY is not configured; allowing the submission without a check.")
    return "unavailable"
  }

  try {
    const response = await fetch(`https://api.usercheck.com/email/${encodeURIComponent(email)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    })

    if (response.status === 400) return "rejected"

    if (!response.ok) {
      console.warn(`[usercheck] Verification returned HTTP ${response.status}; allowing the submission.`)
      return "unavailable"
    }

    const result = (await response.json()) as UserCheckResponse
    if (typeof result.disposable !== "boolean" || typeof result.spam !== "boolean") {
      console.warn("[usercheck] Verification response was incomplete; allowing the submission.")
      return "unavailable"
    }

    return result.disposable || result.spam || result.mx === false ? "rejected" : "accepted"
  } catch {
    console.warn("[usercheck] Verification timed out or failed; allowing the submission.")
    return "unavailable"
  }
}
