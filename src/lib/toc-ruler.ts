/**
 * Geometry for the article table-of-contents ruler: a column of ticks beside
 * the heading list, where the ticks nearest the reading position widen and
 * darken. Pure functions so the scroll handler stays a thin DOM writer.
 *
 * Every heading row has a tick on its centre line. The ruler extends
 * `EDGE_TICKS` beyond the first and last row centres so it covers the full
 * height of the labels, symmetrically. The leading edge stands for content
 * before the first heading, the trailing edge for the final section.
 */

export const TOC_ROW_HEIGHT = 28
export const TICKS_PER_ROW = 4
export const TICK_PITCH = TOC_ROW_HEIGHT / TICKS_PER_ROW
/** Ticks beyond the first and last row centres, at each end. */
export const EDGE_TICKS = 1

const FIRST_ROW_CENTER = TOC_ROW_HEIGHT / 2
/** Ticks further than this from the focus stay at rest. */
const INFLUENCE_RADIUS = TICK_PITCH * 3
/** Scroll distance over which the focus eases from the first tick onto the first heading's row. */
const LEAD_IN_DISTANCE = 400
const REST_OPACITY = 0.1
const PEAK_OPACITY = 0.5
const PEAK_SCALE = 2

export interface TickStyle {
  opacity: number
  scale: number
}

const REST_STYLE: TickStyle = { opacity: REST_OPACITY, scale: 1 }

/** Number of ticks for a list of `headingCount` rows. */
export function tickCount(headingCount: number): number {
  return headingCount > 0 ? (headingCount - 1) * TICKS_PER_ROW + 1 + EDGE_TICKS * 2 : 0
}

/** Vertical position of a tick, in px from the top of the heading list. */
export function tickCenter(index: number): number {
  return FIRST_ROW_CENTER + (index - EDGE_TICKS) * TICK_PITCH
}

/** Centre line of a heading row, in px from the top of the heading list. */
function rowCenter(row: number): number {
  return FIRST_ROW_CENTER + row * TOC_ROW_HEIGHT
}

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1)
}

/** Opacity and horizontal scale of a tick given the current focus position. */
export function tickStyle(tickY: number, focusY: number | null): TickStyle {
  if (focusY === null) return REST_STYLE

  const proximity = 1 - Math.abs(tickY - focusY) / INFLUENCE_RADIUS
  if (proximity <= 0) return REST_STYLE

  const influence = proximity ** 3
  return {
    opacity: REST_OPACITY + (PEAK_OPACITY - REST_OPACITY) * influence,
    scale: 1 + (PEAK_SCALE - 1) * influence,
  }
}

/** Index of the last heading at or above the reading line, or -1 when none has reached it. */
export function currentHeadingIndex(headingTops: readonly number[], readingLine: number): number {
  let current = -1
  for (let i = 0; i < headingTops.length; i++) {
    if (headingTops[i] > readingLine) break
    current = i
  }
  return current
}

/**
 * Where the focus sits on the ruler, in px from the top of the heading list.
 *
 * @param headingTops Top of each heading, in the same coordinate space as `readingLine`, in document order.
 * @param contentBottom Bottom of the article body, same coordinate space.
 * @param readingLine The line a heading crosses to become current.
 * @returns `null` only when there are no headings. Above the first heading the
 *   focus rests on the first tick, then eases onto the first row as it approaches.
 */
export function focusOffset(headingTops: readonly number[], contentBottom: number, readingLine: number): number | null {
  const count = headingTops.length
  if (count === 0) return null

  const firstTick = tickCenter(0)
  const lastTick = tickCenter(tickCount(count) - 1)
  const current = currentHeadingIndex(headingTops, readingLine)

  if (current < 0) {
    const approach = 1 - clamp01((headingTops[0] - readingLine) / LEAD_IN_DISTANCE)
    return firstTick + (rowCenter(0) - firstTick) * approach
  }

  const isLast = current === count - 1
  const sectionStart = headingTops[current]
  const span = (isLast ? contentBottom : headingTops[current + 1]) - sectionStart
  const progress = span > 0 ? clamp01((readingLine - sectionStart) / span) : 0
  const from = rowCenter(current)
  const to = isLast ? lastTick : rowCenter(current + 1)
  return from + (to - from) * progress
}

/**
 * Inverse of {@link focusOffset}: the content position that should sit on the
 * reading line for the ruler to peak at `offset`. Used to scrub the page by
 * pointing at the ruler.
 *
 * @param offset Px from the top of the heading list; clamped to the ruler.
 * @param headingTops Top of each heading, in document order, in any one coordinate space.
 * @param contentBottom Bottom of the article body, same coordinate space.
 * @returns A position in that coordinate space, or `null` when there are no headings.
 */
export function contentPositionForOffset(offset: number, headingTops: readonly number[], contentBottom: number): number | null {
  const count = headingTops.length
  if (count === 0) return null

  const firstTick = tickCenter(0)
  const lastTick = tickCenter(tickCount(count) - 1)
  const lastRow = count - 1
  const y = Math.min(Math.max(offset, firstTick), lastTick)

  if (y < rowCenter(0)) {
    const approach = (y - firstTick) / (rowCenter(0) - firstTick)
    return headingTops[0] - LEAD_IN_DISTANCE * (1 - approach)
  }

  if (y >= rowCenter(lastRow)) {
    const progress = lastTick > rowCenter(lastRow) ? (y - rowCenter(lastRow)) / (lastTick - rowCenter(lastRow)) : 0
    return headingTops[lastRow] + (contentBottom - headingTops[lastRow]) * progress
  }

  const row = Math.floor((y - rowCenter(0)) / TOC_ROW_HEIGHT)
  const progress = (y - rowCenter(row)) / TOC_ROW_HEIGHT
  return headingTops[row] + (headingTops[row + 1] - headingTops[row]) * progress
}
