import type { Where } from "payload"

export const ARTICLES_PER_PAGE = 12

export type ReadingTime = "short" | "medium" | "long"
export type SortOption = "newest" | "oldest" | "longest" | "shortest"
export interface WritingFilters {
  search: string
  tags: string[]
  readingTime: ReadingTime | null
  sort: SortOption
}
export type ArchiveParams = Record<string, string | string[] | undefined>
export const defaultFilters: WritingFilters = { search: "", tags: [], readingTime: null, sort: "newest" }

export function readArchiveParams(params: ArchiveParams) {
  const { q, tag, time, sort, page } = params
  const pageNumber = page === undefined ? 1 : typeof page === "string" && /^[1-9]\d*$/.test(page) ? Number(page) : NaN
  const filters: WritingFilters = {
    search: typeof q === "string" ? q.trim() : "",
    tags: Array.isArray(tag) ? [...new Set(tag.filter(Boolean))] : tag ? [tag] : [],
    readingTime: time === "short" || time === "medium" || time === "long" ? time : null,
    sort: sort === "oldest" || sort === "longest" || sort === "shortest" ? sort : "newest",
  }
  return { filters, page: Number.isSafeInteger(pageNumber * ARTICLES_PER_PAGE) ? pageNumber : null }
}

export function hasArchiveFilters(filters: WritingFilters): boolean {
  return !!(filters.search || filters.tags.length || filters.readingTime || filters.sort !== "newest")
}

export function archivePath(page: number, filters: WritingFilters = defaultFilters): string {
  const query = new URLSearchParams()
  if (filters.search.trim()) query.set("q", filters.search.trim())
  for (const tag of filters.tags) query.append("tag", tag)
  if (filters.readingTime) query.set("time", filters.readingTime)
  if (filters.sort !== "newest") query.set("sort", filters.sort)
  if (page > 1) query.set("page", String(page))
  return query.size ? `/writing?${query}` : "/writing"
}

export function archiveQuery(filters: WritingFilters, excluded: string[] = []) {
  const and: Where[] = [{ status: { equals: "published" } }]
  if (excluded.length) and.push({ id: { not_in: excluded } })
  if (filters.search) and.push({ or: [{ title: { contains: filters.search } }, { excerpt: { contains: filters.search } }] })
  if (filters.tags.length) and.push({ tags: { in: filters.tags } })
  if (filters.readingTime === "short") and.push({ readingTime: { exists: true, less_than_equal: 5 } })
  if (filters.readingTime === "medium") and.push({ readingTime: { greater_than: 5, less_than_equal: 15 } })
  if (filters.readingTime === "long") and.push({ readingTime: { greater_than: 15 } })
  const sortFields = { newest: "-publishedAt", oldest: "publishedAt", longest: "-readingTime", shortest: "readingTime" }
  return { where: { and }, sort: [sortFields[filters.sort], "-id"] }
}
