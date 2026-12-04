import { describe, expect, it } from "vitest"

import { statCellClasses, statGridClasses } from "@/lib/stat-cell"

describe("statGridClasses", () => {
  it("stays two columns for two stats", () => {
    expect(statGridClasses(2)).toBe("grid grid-cols-2 border-t border-b border-border")
  })

  it("uses the 4-column lg step for more than two stats", () => {
    expect(statGridClasses(4)).toContain("lg:grid-cols-4")
    expect(statGridClasses(6)).toContain("lg:grid-cols-4")
  })
})

describe("statCellClasses — four stats (seeded config)", () => {
  it("gives the first cell no left padding or borders", () => {
    const c = statCellClasses(0)
    expect(c).toContain("pl-0")
    expect(c).not.toContain("border-l")
  })

  it("gives odd cells a left border at 2-col", () => {
    expect(statCellClasses(1)).toContain("border-l")
    expect(statCellClasses(3)).toContain("border-l")
  })

  it("moves the second-row top border off row 1 at lg", () => {
    const c = statCellClasses(2)
    expect(c).toContain("border-t")
    expect(c).toContain("lg:border-t-0")
    expect(c).toContain("lg:pl-5")
  })

  it("adds an lg left border for cells 2 and 3", () => {
    expect(statCellClasses(2)).toContain("lg:border-l")
    expect(statCellClasses(3)).toContain("lg:border-l")
  })
})

describe("statCellClasses — two stats", () => {
  const tokens = (c: string) => new Set(c.split(" "))

  it("draws only the single middle divider", () => {
    const first = tokens(statCellClasses(0))
    expect(first.has("border-l")).toBe(false)
    expect(first.has("border-t")).toBe(false)
    expect(tokens(statCellClasses(1)).has("border-l")).toBe(true)
    expect(tokens(statCellClasses(1)).has("border-t")).toBe(false)
  })
})

describe("statCellClasses — six stats (CMS allows up to 6)", () => {
  it("keeps row-2 top borders at lg for cells 4 and 5", () => {
    for (const i of [4, 5]) {
      const c = statCellClasses(i)
      expect(c).toContain("border-t")
      expect(c).not.toContain("lg:border-t-0")
    }
  })

  it("keeps row-1 cells border-t-free at lg even when the grid is full", () => {
    for (const i of [0, 1, 2, 3]) {
      expect(statCellClasses(i)).toContain("lg:border-t-0")
    }
  })

  it("left-aligns the first column of both lg rows", () => {
    expect(statCellClasses(4)).toContain("pl-0")
    expect(statCellClasses(4)).not.toContain("lg:pl-5")
    expect(statCellClasses(5)).toContain("lg:border-l")
  })
})
