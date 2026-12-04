import { describe, expect, it } from "vitest"

import type { Post } from "../types"
import {
  archivePath,
  archiveQuery,
  defaultFilters,
  filterArchivePosts,
  readArchiveParams,
  readArchiveParamsFromSearchParams,
} from "../writing-archive"

function makePost(overrides: Partial<Post> & Pick<Post, "id" | "title" | "slug">): Post {
  return {
    excerpt: null,
    cover: null,
    tags: [],
    publishedAt: "2026-01-01T00:00:00.000Z",
    readingTime: 5,
    featured: false,
    ...overrides,
  }
}

describe("writing archive URLs", () => {
  it("gives the first and later pages distinct canonical URLs", () => {
    expect(archivePath(1)).toBe("/writing")
    expect(archivePath(2)).toBe("/writing?page=2")
  })

  it("keeps search, multiple tags and sort options when following a page link", () => {
    const { filters } = readArchiveParams({ q: " SSR ", tag: ["C++", "React", "React"], time: "medium", sort: "oldest" })
    const query = new URL(archivePath(2, filters), "https://example.org").searchParams
    expect(query.getAll("tag")).toEqual(["C++", "React"])
    expect(query.get("q")).toBe("SSR")
    expect(query.get("page")).toBe("2")
    expect(query.get("time")).toBe("medium")
    expect(query.get("sort")).toBe("oldest")
  })

  it("parses URLSearchParams with repeated tags and page numbers", () => {
    const params = new URLSearchParams("tag=React&tag=Next.js&page=2&time=long&sort=longest&q=+cache+")
    const parsed = readArchiveParamsFromSearchParams(params)
    expect(parsed.page).toBe(2)
    expect(parsed.filters).toEqual({
      search: "cache",
      tags: ["React", "Next.js"],
      readingTime: "long",
      sort: "longest",
    })
  })

  it("rejects invalid or ambiguous page numbers", () => {
    for (const page of ["0", "-1", "1.5", "1e3", "Infinity", "9007199254740991", ["1", "2"]]) {
      expect(readArchiveParams({ page }).page).toBeNull()
    }
  })

  it("limits the archive to published content and reserves pinned posts for the first page", () => {
    expect(archiveQuery(defaultFilters, ["pinned"]).where.and).toEqual([
      { status: { equals: "published" } },
      { id: { not_in: ["pinned"] } },
    ])
    expect(archiveQuery(defaultFilters).sort).toEqual(["-publishedAt", "-id"])
  })
})

describe("filterArchivePosts", () => {
  const featured = makePost({
    id: "p-featured",
    title: "Featured Deep Dive",
    slug: "featured-deep-dive",
    featured: true,
    publishedAt: "2026-06-01T00:00:00.000Z",
    readingTime: 18,
    tags: ["Architecture"],
  })
  const posts: Post[] = [
    featured,
    ...Array.from({ length: 14 }, (_, i) =>
      makePost({
        id: `p-${String(i + 1).padStart(2, "0")}`,
        title: i === 0 ? "Next.js ISR Guide" : `Article ${i + 1}`,
        slug: `article-${i + 1}`,
        excerpt: i === 1 ? "How caching works with Payload" : "Engineering notes",
        publishedAt: `2026-05-${String(28 - i).padStart(2, "0")}T00:00:00.000Z`,
        readingTime: i === 0 ? 3 : i === 1 ? 10 : 6,
        tags: i % 2 === 0 ? ["Next.js"] : ["React"],
      }),
    ),
  ]

  it("shows featured post on page 1 and excludes it from paginated chronological rows", () => {
    const page1 = filterArchivePosts(posts, 1, defaultFilters)
    expect(page1.featured.map((p) => p.id)).toEqual(["p-featured"])
    expect(page1.rows).toHaveLength(12)
    expect(page1.totalPages).toBe(2)
    expect(page1.rows.some((p) => p.id === "p-featured")).toBe(false)

    const page2 = filterArchivePosts(posts, 2, defaultFilters)
    expect(page2.featured).toEqual([])
    expect(page2.rows).toHaveLength(2)
    expect(page2.allTags).toEqual(["Architecture", "Next.js", "React"])
  })

  it("includes featured posts in filtered/sorted results and hides featured banner", () => {
    const bySearch = filterArchivePosts(posts, 1, { ...defaultFilters, search: "deep dive" })
    expect(bySearch.featured).toEqual([])
    expect(bySearch.rows.map((p) => p.id)).toEqual(["p-featured"])

    const byReadingTime = filterArchivePosts(posts, 1, { ...defaultFilters, readingTime: "short" })
    expect(byReadingTime.rows.map((p) => p.id)).toEqual(["p-01"])

    const bySort = filterArchivePosts(posts, 1, { ...defaultFilters, sort: "longest" })
    expect(bySort.featured).toEqual([])
    expect(bySort.rows[0]?.id).toBe("p-featured")
  })
})
