import { describe, expect, it } from "vitest"

import { ctaBannerCopy } from "@/lib/availability"

describe("ctaBannerCopy", () => {
  it("claims availability only when the flag is true", () => {
    const open = ctaBannerCopy(true)
    expect(open.heading).toBe("Open to new opportunities")
  })

  it("falls back to a neutral heading when unavailable", () => {
    const closed = ctaBannerCopy(false)
    expect(closed.heading).toBe("Let's work together")
    expect(closed.heading).not.toContain("Open")
  })

  it("never repeats the heading in the eyebrow", () => {
    for (const available of [true, false]) {
      const { eyebrow, heading } = ctaBannerCopy(available)
      expect(eyebrow.toLowerCase()).not.toBe(heading.toLowerCase())
    }
  })
})
