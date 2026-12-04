import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { verifyTurnstileToken } from "@/lib/turnstile"

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubEnv("TURNSTILE_SECRET", "test-secret")
  vi.stubEnv("TURNSTILE_HOSTNAMES", "thefalcon.dev, localhost")
  vi.stubGlobal("fetch", fetchMock)
  fetchMock.mockReset()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe("verifyTurnstileToken", () => {
  it("accepts only a successful response for the expected action and hostname", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ success: true, action: "contact", hostname: "thefalcon.dev" }), { status: 200 }),
    )

    await expect(verifyTurnstileToken("valid-token", "contact")).resolves.toBe(true)

    const [, options] = fetchMock.mock.calls[0]
    expect(options?.body).toEqual(new URLSearchParams({ secret: "test-secret", response: "valid-token" }))
  })

  it.each([
    { success: false, action: "contact", hostname: "thefalcon.dev" },
    { success: true, action: "newsletter", hostname: "thefalcon.dev" },
    { success: true, action: "contact", hostname: "attacker.example" },
  ])("rejects unsuccessful, mismatched-action, or unapproved-host responses", async (result) => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(result), { status: 200 }))

    await expect(verifyTurnstileToken("valid-token", "contact")).resolves.toBe(false)
  })

  it("fails closed without sending a request for invalid tokens or missing configuration", async () => {
    await expect(verifyTurnstileToken("", "contact")).resolves.toBe(false)
    await expect(verifyTurnstileToken("x".repeat(2049), "contact")).resolves.toBe(false)

    vi.stubEnv("TURNSTILE_SECRET", "")
    await expect(verifyTurnstileToken("valid-token", "contact")).resolves.toBe(false)

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects local hostnames in production configuration", async () => {
    vi.stubEnv("NODE_ENV", "production")
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ success: true, action: "contact", hostname: "thefalcon.dev" }), { status: 200 }),
    )

    await expect(verifyTurnstileToken("valid-token", "contact")).resolves.toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("fails closed when Siteverify returns an HTTP error", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }))

    await expect(verifyTurnstileToken("valid-token", "contact")).resolves.toBe(false)
  })
})
