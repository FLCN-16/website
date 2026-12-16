import type { Where } from "payload"

import type { Post } from "./types"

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

export function tagArchivePath(tag: string, page = 1): string {
  const base = `/writing/tag/${encodeURIComponent(tag)}`
  return page > 1 ? `${base}/page/${page}` : base
}

export function archivePath(page: number, filters: WritingFilters = defaultFilters): string {
  if (filters.tags.length === 1 && !filters.search.trim() && !filters.readingTime && filters.sort === "newest") {
    return tagArchivePath(filters.tags[0], page)
  }

  const query = new URLSearchParams()
  if (filters.search.trim()) query.set("q", filters.search.trim())
  for (const tag of filters.tags) query.append("tag", tag)
  if (filters.readingTime) query.set("time", filters.readingTime)
  if (filters.sort !== "newest") query.set("sort", filters.sort)
  if (page > 1) query.set("page", String(page))
  return query.size ? `/writing?${query}` : "/writing"
}

export function readArchiveParamsFromSearchParams(searchParams: Pick<URLSearchParams, "keys" | "getAll">) {
  const params: ArchiveParams = {}
  for (const key of new Set(searchParams.keys())) {
    const values = searchParams.getAll(key)
    params[key] = values.length > 1 ? values : values[0]
  }
  return readArchiveParams(params)
}

export function pickFeaturedPosts(posts: Post[]): Post[] {
  const featured = posts.find((post) => post.featured)
  return featured ? [featured] : []
}

export function collectArchiveTags(posts: Post[], extraTags: string[] = []): string[] {
  return [...new Set([...extraTags, ...posts.flatMap((post) => post.tags ?? [])])].sort()
}

function compareDesc(a: string | null | undefined, b: string | null | undefined): number {
  if (!a && !b) return 0
  if (!a) return 1
  if (!b) return -1
  return b > a ? 1 : b < a ? -1 : 0
}

function compareAsc(a: string | null | undefined, b: string | null | undefined): number {
  if (!a && !b) return 0
  if (!a) return -1
  if (!b) return 1
  return a > b ? 1 : a < b ? -1 : 0
}

export function filterArchivePosts(allPosts: Post[], page: number, filters: WritingFilters) {
  const filtered = hasArchiveFilters(filters)
  const highlights = pickFeaturedPosts(allPosts)
  const excludedIds = filtered ? new Set<string>() : new Set(highlights.map((post) => post.id))
  const needle = filters.search.trim().toLowerCase()

  const matching = allPosts.filter((post) => {
    if (excludedIds.has(post.id)) return false
    if (needle) {
      const inTitle = post.title.toLowerCase().includes(needle)
      const inExcerpt = (post.excerpt ?? "").toLowerCase().includes(needle)
      if (!inTitle && !inExcerpt) return false
    }
    if (filters.tags.length && !filters.tags.some((tag) => post.tags?.includes(tag))) {
      return false
    }
    if (filters.readingTime === "short" && !(post.readingTime != null && post.readingTime <= 5)) {
      return false
    }
    if (filters.readingTime === "medium" && !(post.readingTime != null && post.readingTime > 5 && post.readingTime <= 15)) {
      return false
    }
    if (filters.readingTime === "long" && !(post.readingTime != null && post.readingTime > 15)) {
      return false
    }
    return true
  })

  matching.sort((a, b) => {
    let cmp = 0
    if (filters.sort === "newest") cmp = compareDesc(a.publishedAt, b.publishedAt)
    else if (filters.sort === "oldest") cmp = compareAsc(a.publishedAt, b.publishedAt)
    else if (filters.sort === "longest") cmp = (b.readingTime ?? -1) - (a.readingTime ?? -1)
    else if (filters.sort === "shortest") cmp = (a.readingTime ?? Number.POSITIVE_INFINITY) - (b.readingTime ?? Number.POSITIVE_INFINITY)

    if (cmp !== 0) return cmp
    return compareDesc(a.id, b.id)
  })

  const totalPages = Math.ceil(matching.length / ARTICLES_PER_PAGE)
  const start = (page - 1) * ARTICLES_PER_PAGE
  const rows = matching.slice(start, start + ARTICLES_PER_PAGE)
  const featured = !filtered && page === 1 ? highlights : []

  return {
    featured,
    rows,
    totalPages,
    count: matching.length,
    allTags: collectArchiveTags(allPosts, filters.tags),
  }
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
