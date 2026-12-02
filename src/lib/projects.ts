// ─── Text normalization ───────────────────────────────────────────────────────

/** Lowercase, collapse whitespace and drop trailing punctuation for comparisons. */
export function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "")
}

// ─── Highlight cleanup ────────────────────────────────────────────────────────

/** A highlight restates the description when equal or when one extends the other. */
const RESTATE_PREFIX = 40

function restates(a: string, b: string): boolean {
  if (a === b) return true
  const n = Math.min(RESTATE_PREFIX, a.length, b.length)
  return n >= RESTATE_PREFIX && a.slice(0, n) === b.slice(0, n)
}

/**
 * CMS projects have historically stored their lead description as the first
 * highlight and occasionally contain empty or repeated points — the card then
 * renders the same text twice with orphaned dash markers. Keep only distinct,
 * non-empty points and drop any that restate the card's description.
 */
export function normalizeProjectHighlights(
  highlights: string[],
  description?: string
): string[] {
  const desc = description ? normalizeText(description) : ""
  const seen = new Set<string>()
  const result: string[] = []

  for (const raw of highlights) {
    const point = raw.trim()
    if (!point) continue
    const key = normalizeText(point)
    if (desc && restates(key, desc)) continue
    if (seen.has(key)) continue
    seen.add(key)
    result.push(point)
  }

  return result
}

/** A card shows a lead line plus at most two short points. */
export const MAX_CARD_POINTS = 2

export function projectCardPoints(
  highlights: string[],
  description?: string
): string[] {
  return normalizeProjectHighlights(highlights, description).slice(
    0,
    MAX_CARD_POINTS
  )
}

/** Tag chips stay restrained: at most three, with a count for the overflow. */
export const MAX_CARD_TAGS = 3

export function projectCardTags(tags: string[]): string[] {
  return tags.slice(0, MAX_CARD_TAGS)
}

export function extraTagCount(tags: string[]): number {
  return Math.max(0, tags.length - MAX_CARD_TAGS)
}
