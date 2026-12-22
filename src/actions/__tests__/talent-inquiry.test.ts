import { beforeEach, describe, expect, it, vi } from "vitest"

import { submitTalentInquiry } from "../talent-inquiry"

const create = vi.fn()

vi.mock("next/server", () => ({ after: vi.fn() }))
vi.mock("@payload-config", () => ({ default: {} }))
vi.mock("payload", () => ({ getPayload: async () => ({ find: async () => ({ docs: [{ id: "f" }] }), create }) }))
vi.mock("@/emails/talent-inquiry-notification", () => ({ TalentInquiryNotification: () => null }))
vi.mock("@/lib/data", () => ({ getCachedSiteSettings: async () => null }))
vi.mock("@/lib/email/usercheck", () => ({ verifyEmailWithUserCheck: async () => null }))
vi.mock("@/lib/turnstile", () => ({ verifyTurnstileToken: async () => true }))

const submit = (fileName: string) => {
  const data = new FormData()
  data.set("email", "ada@example.com")
  data.set("jdFile", new File(["x"], fileName))
  return submitTalentInquiry(data)
}

describe("submitTalentInquiry attachment type", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv("RESEND_API_KEY", "")
  })

  it.each(["jd.exe", "jd.pdf.html", "jd"])("rejects %s before saving", async (name) => {
    expect((await submit(name)).ok).toBe(false)
    expect(create).not.toHaveBeenCalled()
  })

  it.each(["jd.pdf", "JD.DOCX", "jd.doc"])("accepts %s", async (name) => {
    expect(await submit(name)).toEqual({ ok: true })
  })
})
