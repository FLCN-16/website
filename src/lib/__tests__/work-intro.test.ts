import { describe, expect, it } from "vitest"

import { workIntroCopy } from "@/lib/work-intro"

describe("workIntroCopy", () => {
  it("is true for a single work entry", () => {
    const copy = workIntroCopy(1)
    expect(copy).toContain("case study")
    expect(copy).not.toContain("case studies")
  })

  it("is true for five work entries", () => {
    const copy = workIntroCopy(5)
    expect(copy).toContain("case studies")
    expect(copy).not.toContain("Three")
  })

  it("never hardcodes a count word", () => {
    for (const count of [1, 2, 3, 4, 5, 10]) {
      expect(workIntroCopy(count)).not.toMatch(/\b(One|Two|Three|Four|Five|Ten)\b/)
    }
  })
})
