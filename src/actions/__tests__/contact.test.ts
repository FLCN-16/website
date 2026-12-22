import { beforeEach, describe, expect, it, vi } from "vitest"

import { submitContact } from "../contact"

const send = vi.fn()
const find = vi.fn()
const create = vi.fn()

vi.mock("next/server", () => ({ after: vi.fn() }))
vi.mock("@payload-config", () => ({ default: {} }))
vi.mock("payload", () => ({ getPayload: async () => ({ find, create }) }))
vi.mock("resend", () => ({
  Resend: class {
    emails = { send }
  },
}))
vi.mock("@/emails/contact-confirmation", () => ({ ContactConfirmation: () => null }))
vi.mock("@/emails/contact-notification", () => ({ ContactNotification: () => null }))
vi.mock("@/lib/data", () => ({ getCachedSiteSettings: async () => null }))
vi.mock("@/lib/email/usercheck", () => ({ verifyEmailWithUserCheck: async () => null }))
vi.mock("@/lib/turnstile", () => ({ verifyTurnstileToken: async () => true }))

const form = { name: "Ada", email: "ada@example.com", inquiry: "other", message: "A message long enough to pass." }

describe("submitContact when Resend rejects the email", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv("RESEND_API_KEY", "test")
    vi.spyOn(console, "error").mockImplementation(() => {})
    send.mockResolvedValue({ data: null, error: { message: "rejected" } })
  })

  it("succeeds if the submission was saved", async () => {
    find.mockResolvedValue({ docs: [{ id: "f" }] })
    expect(await submitContact(form, "t")).toEqual({ ok: true })
    expect(create).toHaveBeenCalledOnce()
  })

  it.each([[[]], [[{ id: "f", enabled: false }]]])("fails if nothing was saved", async (docs) => {
    find.mockResolvedValue({ docs })
    expect((await submitContact(form, "t")).ok).toBe(false)
    expect(create).not.toHaveBeenCalled()
  })
})
