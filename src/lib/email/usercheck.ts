type UserCheckResponse = {
  disposable?: unknown
  mx?: unknown
  spam?: unknown
}

/** Check an address once per form submission. API outages fail open and never block the form. */
export async function verifyEmailWithUserCheck(email: string): Promise<string | null> {
  const apiKey = process.env.USERCHECK_API_KEY?.trim()
  if (!apiKey) {
    console.warn("[usercheck] USERCHECK_API_KEY is not configured; allowing the submission without a check.")
    return null
  }

  try {
    const response = await fetch(`https://api.usercheck.com/email/${encodeURIComponent(email)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    })

    if (response.status === 400) return "Please enter a valid email address."

    if (!response.ok) {
      console.warn(`[usercheck] Verification returned HTTP ${response.status}; allowing the submission.`)
      return null
    }

    const result = (await response.json()) as UserCheckResponse
    if (typeof result.disposable !== "boolean" || typeof result.spam !== "boolean") {
      console.warn("[usercheck] Verification response was incomplete; allowing the submission.")
      return null
    }

    if (result.disposable) return "This is a disposable email address. Please use a different address."
    if (result.spam) return "This email address is flagged for spam or abuse. Please use another address."
    if (result.mx === false) return "This email domain can't receive email. Please check the address or use another one."

    return null
  } catch {
    console.warn("[usercheck] Verification timed out or failed; allowing the submission.")
    return null
  }
}
