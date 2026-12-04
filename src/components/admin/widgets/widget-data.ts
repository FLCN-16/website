export type InquiryData = { type: string; count: number }
export type MonthData = { month: string; count: number }
export type TagData = { tag: string; count: number }

export type SubmissionField = { field?: string | null; value?: string | null }

const INQUIRY_LABELS: Record<string, string> = {
  project: "New Project",
  consulting: "Consulting",
  fulltime: "Full-time",
  other: "Other",
}

export function groupByInquiry(docs: Array<{ submissionData?: SubmissionField[] | null }>): InquiryData[] {
  const counts: Record<string, number> = {}

  for (const doc of docs) {
    const val = doc.submissionData?.find((field) => field.field === "inquiry")?.value ?? "other"
    counts[val] = (counts[val] ?? 0) + 1
  }

  return Object.entries(counts)
    .map(([key, count]) => ({ type: INQUIRY_LABELS[key] ?? key, count }))
    .sort((a, b) => b.count - a.count)
}

export function buildActivityData(docs: Array<{ publishedAt?: string | null | undefined }>, now: Date): MonthData[] {
  const slots: MonthData[] = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(now)
    date.setMonth(date.getMonth() - (11 - i))
    return {
      month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      count: 0,
    }
  })
  const slotIndexes = new Map(slots.map((slot, index) => [slot.month, index]))

  for (const doc of docs) {
    if (!doc.publishedAt) continue
    const date = new Date(doc.publishedAt)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
    const index = slotIndexes.get(key)
    if (index !== undefined) slots[index].count++
  }

  return slots
}

export function countTagFrequency(docs: Array<{ tags?: string[] | null }>): TagData[] {
  const counts: Record<string, number> = {}

  for (const doc of docs) {
    for (const tag of doc.tags ?? []) {
      if (tag) counts[tag] = (counts[tag] ?? 0) + 1
    }
  }

  return Object.entries(counts)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
}
