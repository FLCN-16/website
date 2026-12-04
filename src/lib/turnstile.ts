const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"
const MAX_TOKEN_LENGTH = 2048

interface SiteverifyResponse {
  success: boolean
  action?: string
  hostname?: string
}

function isSiteverifyResponse(value: unknown): value is SiteverifyResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    typeof value.success === "boolean" &&
    (!("action" in value) || typeof value.action === "string") &&
    (!("hostname" in value) || typeof value.hostname === "string")
  )
}

export async function verifyTurnstileToken(token: unknown, expectedAction: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET
  const hostnames = new Set(
    (process.env.TURNSTILE_HOSTNAMES ?? "")
      .split(",")
      .map((hostname) => hostname.trim().toLowerCase())
      .filter(Boolean),
  )

  if (typeof token !== "string" || token.length === 0 || token.length > MAX_TOKEN_LENGTH || !secret?.trim() || hostnames.size === 0) {
    return false
  }

  if (process.env.NODE_ENV === "production" && (hostnames.has("localhost") || hostnames.has("127.0.0.1"))) {
    return false
  }

  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({ secret, response: token }),
    })
    if (!response.ok) {
      console.error(`[turnstile] Siteverify returned HTTP ${response.status}`)
      return false
    }

    const result: unknown = await response.json()
    return (
      isSiteverifyResponse(result) &&
      result.success === true &&
      result.action === expectedAction &&
      typeof result.hostname === "string" &&
      hostnames.has(result.hostname.toLowerCase())
    )
  } catch (error) {
    console.error("[turnstile] Siteverify request failed:", error)
    return false
  }
}
