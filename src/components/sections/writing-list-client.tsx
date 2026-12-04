"use client"

import { Fragment, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"

import Link from "next/link"
import { useSearchParams } from "next/navigation"

import { ChipFilters } from "@/components/writing/chip-filters"
import { FeaturedSwiper } from "@/components/writing/featured-swiper"
import { PostRow } from "@/components/writing/post-row"
import { trackEvent } from "@/lib/analytics"
import type { Post } from "@/lib/types"
import {
  archivePath,
  defaultFilters,
  filterArchivePosts,
  hasArchiveFilters,
  readArchiveParamsFromSearchParams,
  type WritingFilters,
} from "@/lib/writing-archive"

interface WritingListClientProps {
  allPosts: Post[]
  initialFeatured: Post[]
  initialRows: Post[]
  initialTotalPages: number
  allTags: string[]
}

interface ArchiveState {
  page: number
  filters: WritingFilters
}

const DEFAULT_STATE: ArchiveState = {
  page: 1,
  filters: defaultFilters,
}

function areFiltersEqual(a: WritingFilters, b: WritingFilters): boolean {
  return (
    a.search === b.search &&
    a.readingTime === b.readingTime &&
    a.sort === b.sort &&
    a.tags.length === b.tags.length &&
    a.tags.every((tag, index) => tag === b.tags[index])
  )
}

function ArchiveSearchParamsSync({ onSync }: { onSync: (state: ArchiveState) => void }) {
  const searchParams = useSearchParams()
  const key = searchParams.toString()

  useEffect(() => {
    const { page, filters } = readArchiveParamsFromSearchParams(searchParams)
    onSync({ page: page ?? 1, filters })
    // `key` reflects the full serialized query string without re-firing on unstable object identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, onSync])

  return null
}

export function WritingListClient({
  allPosts,
  initialFeatured,
  initialRows,
  initialTotalPages,
  allTags: initialTags,
}: WritingListClientProps) {
  const [archiveState, setArchiveState] = useState<ArchiveState>(DEFAULT_STATE)
  const [typedSearch, setTypedSearch] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const handleUrlSync = useCallback((next: ArchiveState) => {
    setArchiveState((prev) => {
      if (prev.page === next.page && areFiltersEqual(prev.filters, next.filters)) {
        return prev
      }
      return next
    })
  }, [])

  function navigate(nextPage: number, nextFilters: WritingFilters, historyMode: "replace" | "push" = "replace") {
    clearTimeout(timer.current)
    setTypedSearch(null)
    setArchiveState({ page: nextPage, filters: nextFilters })

    const nextUrl = archivePath(nextPage, nextFilters)
    if (typeof window !== "undefined") {
      if (historyMode === "push") {
        window.history.pushState(null, "", nextUrl)
      } else {
        window.history.replaceState(null, "", nextUrl)
      }
    }
  }

  const { page, filters } = archiveState
  const isDefaultView = page === 1 && !hasArchiveFilters(filters)

  const computed = useMemo(() => {
    if (isDefaultView) {
      return {
        featured: initialFeatured,
        rows: initialRows,
        totalPages: initialTotalPages,
        allTags: initialTags,
      }
    }
    return filterArchivePosts(allPosts, page, filters)
  }, [isDefaultView, initialFeatured, initialRows, initialTotalPages, initialTags, allPosts, page, filters])

  const search = typedSearch ?? filters.search
  const currentFilters = { ...filters, search }
  const chronological = !hasArchiveFilters(filters)

  function handlePageLinkClick(e: React.MouseEvent<HTMLAnchorElement>, targetPage: number) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    navigate(targetPage, filters, "push")
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }

  return (
    <section className="pt-10 pb-20 md:pt-14 md:pb-28">
      <Suspense fallback={null}>
        <ArchiveSearchParamsSync onSync={handleUrlSync} />
      </Suspense>
      <div className="pb-12 border-b border-border">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-4">Writing</p>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">
            {page === 1 ? "Articles & Thoughts." : `Articles & Thoughts. Page ${page}.`}
          </h1>
          <p className="text-muted-foreground max-w-sm leading-relaxed text-sm md:text-base md:text-right">
            Essays on frontend engineering, system design, and the craft of building software that lasts.
          </p>
        </div>
      </div>
      <ChipFilters
        posts={allPosts}
        search={search}
        allTags={computed.allTags}
        selectedTags={filters.tags}
        selectedReadingTime={filters.readingTime}
        sort={filters.sort}
        activeFilterCount={filters.tags.length + Number(!!filters.readingTime) + Number(!!search)}
        onSearchChange={(value) => {
          setTypedSearch(value)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => {
            if (value.trim()) trackEvent({ event: "search", search_term: value.trim() })
            navigate(1, { ...filters, search: value.trim() })
          }, 300)
        }}
        onTagToggle={(tag) => {
          trackEvent({ event: "filter_apply", filter_type: "tag", filter_value: tag })
          navigate(1, {
            ...currentFilters,
            tags: filters.tags.includes(tag) ? filters.tags.filter((t) => t !== tag) : [...filters.tags, tag],
          })
        }}
        onReadingTimeSelect={(readingTime) => {
          trackEvent({ event: "filter_apply", filter_type: "reading_time", filter_value: readingTime ?? "none" })
          navigate(1, { ...currentFilters, readingTime })
        }}
        onSortChange={(sort) => {
          trackEvent({ event: "filter_apply", filter_type: "sort", filter_value: sort })
          navigate(1, { ...currentFilters, sort })
        }}
        onClearAll={() => navigate(1, defaultFilters)}
      />
      {computed.featured.length > 0 && (
        <div className="mt-10">
          <FeaturedSwiper posts={computed.featured} />
        </div>
      )}
      {computed.rows.length > 0 && (
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {computed.featured.length > 0 && (
            <h2 className="col-span-full font-mono text-xs uppercase tracking-widest text-muted-foreground">All articles</h2>
          )}
          {computed.rows.map((post, index) => {
            const year = post.publishedAt?.slice(0, 4) || "Undated"
            const previousYear = computed.rows[index - 1]?.publishedAt?.slice(0, 4) || "Undated"
            const showYear = chronological && index > 0 && year !== previousYear
            return (
              <Fragment key={post.id}>
                {showYear && <h2 className="col-span-full font-mono text-sm text-muted-foreground">{year}</h2>}
                <PostRow post={post} />
              </Fragment>
            )
          })}
        </div>
      )}
      {!computed.rows.length && !computed.featured.length && (
        <div className="py-8 flex flex-wrap items-center gap-4">
          <p className="text-sm text-muted-foreground">No articles found.</p>
          {(page > 1 || hasArchiveFilters(filters)) && (
            <button
              type="button"
              onClick={() => navigate(1, defaultFilters)}
              className="font-mono text-xs underline underline-offset-4 text-muted-foreground hover:text-foreground transition-colors"
            >
              Reset view
            </button>
          )}
        </div>
      )}
      {computed.totalPages > 1 && (
        <nav aria-label="Article archive pages" className="mt-10 flex flex-wrap items-center gap-6 border-t border-border pt-5 text-sm">
          {page > 1 && (
            <Link rel="prev" href={archivePath(page - 1, filters)} onClick={(e) => handlePageLinkClick(e, page - 1)}>
              ← Previous page
            </Link>
          )}
          <span className="text-muted-foreground">
            Page {page} of {computed.totalPages}
          </span>
          {page < computed.totalPages && (
            <Link rel="next" href={archivePath(page + 1, filters)} onClick={(e) => handlePageLinkClick(e, page + 1)}>
              Next page →
            </Link>
          )}
        </nav>
      )}
    </section>
  )
}
