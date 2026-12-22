import { describe, expect, it } from "vitest"

import { contactSchema } from "@/lib/schemas/contact"
import { dataRequestSchema } from "@/lib/schemas/data-request"

describe("form honeypot schemas", () => {
  it("accepts a filled contact honeypot so the server can silently discard it", () => {
    const result = contactSchema.safeParse({
      name: "Canary Verification",
      email: "canary@example.invalid",
      inquiry: "other",
      message: "Turnstile verification canary; no message should be stored.",
      _honeypot: "canary-no-side-effects",
    })

    expect(result.success).toBe(true)
  })

  it("accepts a filled data request honeypot so the server can silently discard it", () => {
    const result = dataRequestSchema.safeParse({
      name: "Canary Verification",
      email: "canary@example.invalid",
      requestType: "access",
      details: "Turnstile verification canary; no request should be stored.",
      consent: true,
      _honeypot: "canary-no-side-effects",
    })

    expect(result.success).toBe(true)
  })
})

describe("form name length", () => {
  it.each([contactSchema, dataRequestSchema])("rejects a name over 100 characters", (schema) => {
    const result = schema.safeParse({ name: "a".repeat(101) })
    expect(result.error?.issues.some((issue) => issue.path[0] === "name")).toBe(true)
  })
})

describe("form name content", () => {
  const nameRejected = (schema: typeof contactSchema | typeof dataRequestSchema, name: string) =>
    Boolean(schema.safeParse({ name }).error?.issues.some((issue) => issue.path[0] === "name"))

  it.each([contactSchema, dataRequestSchema])("rejects links and markup but keeps real names", (schema) => {
    for (const name of ["http://evil.test", "www.evil.test", "WWW.evil.test", "a@evil.test", "<b>Ada</b>", "evil.test/x"]) {
      expect(nameRejected(schema, name), name).toBe(true)
    }
    for (const name of ["Dr. Anne-Marie O'Neil", "José Ñúñez Jr.", "李小龙", "Smith, John (Jack)"]) {
      expect(nameRejected(schema, name), name).toBe(false)
    }
  })
})
