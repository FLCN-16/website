import { describe, expect, it } from "vitest"

import { archivePath, archiveQuery, defaultFilters, readArchiveParams } from "../writing-archive"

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
