import { describe, expect, it } from "vitest"

import { serializeJsonForInlineScript } from "../serialize-inline-script"

describe("serializeJsonForInlineScript", () => {
  it("escapes HTML-significant characters in serialized values", () => {
    expect(serializeJsonForInlineScript("</script>&")).toBe('"\\u003c/script\\u003e\\u0026"')
  })

  it("preserves ordinary JSON serialization", () => {
    expect(serializeJsonForInlineScript({ enabled: true })).toBe('{"enabled":true}')
  })
})
