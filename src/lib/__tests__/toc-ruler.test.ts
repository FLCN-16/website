import { describe, expect, test } from "vitest"

import {
  contentPositionForOffset,
  currentHeadingIndex,
  EDGE_TICKS,
  focusOffset,
  TICK_PITCH,
  tickCenter,
  tickCount,
  TICKS_PER_ROW,
  tickStyle,
  TOC_ROW_HEIGHT,
} from "@/lib/toc-ruler"

const rowCenter = (row: number) => row * TOC_ROW_HEIGHT + TOC_ROW_HEIGHT / 2
const lastTickOf = (headingCount: number) => tickCenter(tickCount(headingCount) - 1)

describe("tick layout", () => {
  test("extends the same distance beyond the first and last row centres", () => {
    const above = rowCenter(0) - tickCenter(0)
    const below = lastTickOf(4) - rowCenter(3)

    expect(above).toBeCloseTo(EDGE_TICKS * TICK_PITCH)
    expect(below).toBeCloseTo(above)
  })

  test("stays inside the first and last rows", () => {
    expect(tickCenter(0)).toBeGreaterThanOrEqual(0)
    expect(lastTickOf(4)).toBeLessThanOrEqual(4 * TOC_ROW_HEIGHT)
  })

  test("puts a tick on every row centre", () => {
    for (const row of [0, 1, 2, 3]) {
      expect(tickCenter(EDGE_TICKS + row * TICKS_PER_ROW)).toBeCloseTo(rowCenter(row))
    }
  })

  test("has no ticks when there are no headings", () => {
    expect(tickCount(0)).toBe(0)
  })
})

describe("tickStyle", () => {
  test("returns the resting style when nothing is in focus", () => {
    expect(tickStyle(tickCenter(3), null)).toEqual({ opacity: 0.1, scale: 1 })
  })

  test("peaks at double width and half opacity on the focused tick", () => {
    const style = tickStyle(tickCenter(6), tickCenter(6))

    expect(style.scale).toBeCloseTo(2)
    expect(style.opacity).toBeCloseTo(0.5)
  })

  test("falls off cubically over three ticks", () => {
    const focus = tickCenter(6)

    expect(tickStyle(tickCenter(5), focus).scale).toBeCloseTo(1 + (2 / 3) ** 3)
    expect(tickStyle(tickCenter(4), focus).scale).toBeCloseTo(1 + (1 / 3) ** 3)
    expect(tickStyle(tickCenter(4), focus).opacity).toBeCloseTo(0.1 + 0.4 * (1 / 3) ** 3)
  })

  test("leaves ticks three or more pitches away at rest", () => {
    const focus = tickCenter(6)

    expect(tickStyle(focus + TICK_PITCH * 3, focus)).toEqual({ opacity: 0.1, scale: 1 })
    expect(tickStyle(tickCenter(20), focus)).toEqual({ opacity: 0.1, scale: 1 })
  })
})

describe("currentHeadingIndex", () => {
  test("returns -1 until the first heading reaches the reading line", () => {
    expect(currentHeadingIndex([400, 900], 104)).toBe(-1)
    expect(currentHeadingIndex([], 104)).toBe(-1)
  })

  test("returns the last heading at or above the reading line", () => {
    expect(currentHeadingIndex([104, 900], 104)).toBe(0)
    expect(currentHeadingIndex([-500, 96, 900], 104)).toBe(1)
    expect(currentHeadingIndex([-900, -500, -100], 104)).toBe(2)
  })
})

describe("focusOffset", () => {
  test("returns null when there are no headings", () => {
    expect(focusOffset([], 1000, 300)).toBeNull()
  })

  test("rests on the first tick while the first heading is still far below the reading line", () => {
    expect(focusOffset([2000, 2600], 4000, 300)).toBeCloseTo(tickCenter(0))
  })

  test("eases from the first tick to the first row centre as the first heading approaches", () => {
    const approaching = focusOffset([500, 1100], 2000, 300) as number

    expect(approaching).toBeGreaterThan(tickCenter(0))
    expect(approaching).toBeLessThan(rowCenter(0))
  })

  test("sits on a row centre when its heading is exactly on the reading line", () => {
    expect(focusOffset([300, 900], 1500, 300)).toBeCloseTo(rowCenter(0))
    expect(focusOffset([-300, 300], 1500, 300)).toBeCloseTo(rowCenter(1))
  })

  test("moves proportionally between two headings", () => {
    expect(focusOffset([0, 600], 1500, 300)).toBeCloseTo((rowCenter(0) + rowCenter(1)) / 2)
  })

  test("runs from the last row centre to the last tick across the final section", () => {
    expect(focusOffset([-900, -300], 900, 300)).toBeCloseTo((rowCenter(1) + lastTickOf(2)) / 2)
    expect(focusOffset([-2000, -1500], 100, 300)).toBeCloseTo(lastTickOf(2))
  })

  test("peaks exactly one tick when a heading is on the reading line", () => {
    const focus = focusOffset([-300, 300, 900], 1500, 300)
    const scales = Array.from({ length: tickCount(3) }, (_, i) => tickStyle(tickCenter(i), focus).scale)

    expect(scales.filter((scale) => Math.abs(scale - 2) < 1e-9)).toHaveLength(1)
    expect(tickCenter(scales.indexOf(Math.max(...scales)))).toBeCloseTo(rowCenter(1))
  })

  test("does not divide by zero when positions coincide", () => {
    expect(Number.isFinite(focusOffset([300, 300], 300, 300))).toBe(true)
  })
})

describe("contentPositionForOffset", () => {
  const tops = [1000, 1600, 2800]
  const bottom = 4000

  test("returns null when there are no headings", () => {
    expect(contentPositionForOffset(10, [], bottom)).toBeNull()
  })

  test("maps a row centre to that heading's position", () => {
    expect(contentPositionForOffset(rowCenter(0), tops, bottom)).toBeCloseTo(1000)
    expect(contentPositionForOffset(rowCenter(1), tops, bottom)).toBeCloseTo(1600)
    expect(contentPositionForOffset(rowCenter(2), tops, bottom)).toBeCloseTo(2800)
  })

  test("maps the point between two row centres to the middle of that section", () => {
    expect(contentPositionForOffset((rowCenter(1) + rowCenter(2)) / 2, tops, bottom)).toBeCloseTo(2200)
  })

  test("maps the last tick to the bottom of the article", () => {
    expect(contentPositionForOffset(lastTickOf(3), tops, bottom)).toBeCloseTo(bottom)
  })

  test("clamps positions outside the ruler", () => {
    expect(contentPositionForOffset(-50, tops, bottom)).toBeCloseTo(contentPositionForOffset(tickCenter(0), tops, bottom) as number)
    expect(contentPositionForOffset(9999, tops, bottom)).toBeCloseTo(bottom)
  })

  test("is the inverse of focusOffset, so the ruler peaks where the user pointed", () => {
    for (const offset of [tickCenter(0), tickCenter(0) + 3, rowCenter(0), 30, rowCenter(1) + 9, rowCenter(2) + 3, lastTickOf(3)]) {
      const readingLine = contentPositionForOffset(offset, tops, bottom) as number

      expect(focusOffset(tops, bottom, readingLine)).toBeCloseTo(offset)
    }
  })
})
