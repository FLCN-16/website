"use client"

import { Fragment, Suspense, useEffect, useMemo, useRef, useState } from "react"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"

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
  initialFilters: WritingFilters
  initialPage: number
}

interface ArchiveState {
  page: number
  filters: WritingFilters
}

interface WritingArchiveViewProps {
  allPosts: Post[]
  page: number
  filters: WritingFilters
  search: string
  featured: Post[]
  rows: Post[]
  totalPages: number
  allTags: string[]
  onSearchChange: (value: string) => void
  onTagToggle: (tag: string) => void
  onReadingTimeSelect: (readingTime: WritingFilters["readingTime"]) => void
  onSortChange: (sort: WritingFilters["sort"]) => void
  onClearAll: () => void
  onPageLinkClick: (e: React.MouseEvent<HTMLAnchorElement>, targetPage: number) => void
}

const noop = () => {}

const PAGE_LINK_CLASS =
  "text-foreground hover:text-primary-ink transition-colors rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

function WritingArchiveView({
  allPosts,
  page,
  filters,
  search,
  featured,
  rows,
  totalPages,
  allTags,
  onSearchChange,
  onTagToggle,
  onReadingTimeSelect,
  onSortChange,
  onClearAll,
  onPageLinkClick,
}: WritingArchiveViewProps) {
  const chronological = !hasArchiveFilters(filters)
  const singleTagArchive =
    filters.tags.length === 1 && !filters.search && !filters.readingTime && filters.sort === "newest" ? filters.tags[0] : null
  const baseHeading = singleTagArchive ? `Articles tagged “${singleTagArchive}”` : "Essays on building software that lasts"
  const heading = page > 1 ? `${baseHeading} · Page ${page}` : baseHeading

  return (
    <section className="pt-10 pb-20 md:pt-14 md:pb-28">
      <div className="pb-12 border-b border-border">
        <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground mb-4">Writing</p>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 md:gap-12">
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-tight text-balance">{heading}</h1>
          <p className="text-muted-foreground max-w-sm leading-relaxed text-sm md:text-base md:text-right md:shrink-0">
            Frontend engineering, system design and the craft around them
          </p>
        </div>
      </div>
      <ChipFilters
        posts={allPosts}
        search={search}
        allTags={allTags}
        selectedTags={filters.tags}
        selectedReadingTime={filters.readingTime}
        sort={filters.sort}
        activeFilterCount={filters.tags.length + Number(!!filters.readingTime) + Number(!!search)}
        onSearchChange={onSearchChange}
        onTagToggle={onTagToggle}
        onReadingTimeSelect={onReadingTimeSelect}
        onSortChange={onSortChange}
        onClearAll={onClearAll}
      />
      {featured.length > 0 && (
        <div className="mt-10">
          <FeaturedSwiper posts={featured} />
        </div>
      )}
      {rows.length > 0 && (
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {featured.length > 0 && (
            <h2 className="col-span-full font-mono text-xs uppercase tracking-wider text-muted-foreground">All articles</h2>
          )}
          {rows.map((post, index) => {
            const year = post.publishedAt?.slice(0, 4) || "Undated"
            const previousYear = rows[index - 1]?.publishedAt?.slice(0, 4) || "Undated"
            const showYear = chronological && index > 0 && year !== previousYear
            return (
              <Fragment key={post.id}>
                {showYear && (
                  <h2 className="col-span-full mt-7 font-mono text-xs uppercase tracking-wider text-muted-foreground tabular-nums">
                    {year}
                  </h2>
                )}
                <PostRow post={post} />
              </Fragment>
            )
          })}
        </div>
      )}
      {!rows.length && !featured.length && (
        <div className="py-8 flex flex-wrap items-center gap-4">
          <p className="text-sm text-muted-foreground">No articles found.</p>
          {(page > 1 || hasArchiveFilters(filters)) && (
            <button
              type="button"
              onClick={onClearAll}
              className="font-mono text-xs underline underline-offset-4 text-muted-foreground hover:text-foreground transition-colors"
            >
              Reset view
            </button>
          )}
        </div>
      )}
      {totalPages > 1 && (
        <nav
          aria-label="Article archive pages"
          className="mt-12 flex flex-wrap items-center gap-6 border-t border-border pt-6 font-mono text-xs"
        >
          {page > 1 && (
            <Link
              rel="prev"
              href={archivePath(page - 1, filters)}
              onClick={(e) => onPageLinkClick(e, page - 1)}
              className={PAGE_LINK_CLASS}
            >
              ← Previous page
            </Link>
          )}
          <span className="text-muted-foreground tabular-nums">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link
              rel="next"
              href={archivePath(page + 1, filters)}
              onClick={(e) => onPageLinkClick(e, page + 1)}
              className={PAGE_LINK_CLASS}
            >
              Next page →
            </Link>
          )}
        </nav>
      )}
    </section>
  )
}

function WritingListInteractive({
  allPosts,
  initialFeatured,
  initialRows,
  initialTotalPages,
  allTags: initialTags,
  initialFilters,
  initialPage,
}: WritingListClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const searchParamsKey = searchParams.toString()
  const initialUrl = archivePath(initialPage, initialFilters)
  const routeKey = `${initialUrl}?${searchParamsKey}`

  const urlState = useMemo<ArchiveState>(() => {
    if (initialFilters.tags.length) return { page: initialPage, filters: initialFilters }
    const { page, filters } = readArchiveParamsFromSearchParams(new URLSearchParams(searchParamsKey))
    return { page: page ?? 1, filters }
  }, [initialFilters, initialPage, searchParamsKey])

  const [syncedUrlKey, setSyncedUrlKey] = useState(routeKey)
  const [localState, setLocalState] = useState<ArchiveState | null>(null)
  if (syncedUrlKey !== routeKey) {
    setSyncedUrlKey(routeKey)
    setLocalState(null)
  }

  const archiveState = localState ?? urlState
  const [typedSearch, setTypedSearch] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  function navigate(nextPage: number, nextFilters: WritingFilters, historyMode: "replace" | "push" = "replace") {
    clearTimeout(timer.current)
    setTypedSearch(null)
    setLocalState({ page: nextPage, filters: nextFilters })

    const nextUrl = archivePath(nextPage, nextFilters)
    if (new URL(nextUrl, window.location.href).pathname !== window.location.pathname) {
      router[historyMode](nextUrl, { scroll: false })
    } else if (historyMode === "push") {
      window.history.pushState(null, "", nextUrl)
    } else {
      window.history.replaceState(null, "", nextUrl)
    }
  }

  const { page, filters } = archiveState
  const isInitialView = archivePath(page, filters) === initialUrl

  const computed = useMemo(() => {
    if (isInitialView) {
      return {
        featured: initialFeatured,
        rows: initialRows,
        totalPages: initialTotalPages,
        allTags: initialTags,
      }
    }
    return filterArchivePosts(allPosts, page, filters)
  }, [isInitialView, initialFeatured, initialRows, initialTotalPages, initialTags, allPosts, page, filters])

  const search = typedSearch ?? filters.search
  const currentFilters = { ...filters, search }

  function handlePageLinkClick(e: React.MouseEvent<HTMLAnchorElement>, targetPage: number) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    navigate(targetPage, filters, "push")
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }

  return (
    <WritingArchiveView
      allPosts={allPosts}
      page={page}
      filters={filters}
      search={search}
      featured={computed.featured}
      rows={computed.rows}
      totalPages={computed.totalPages}
      allTags={computed.allTags}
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
      onPageLinkClick={handlePageLinkClick}
    />
  )
}

export function WritingListClient(props: WritingListClientProps) {
  return (
    <Suspense
      fallback={
        <WritingArchiveView
          allPosts={props.allPosts}
          page={props.initialPage}
          filters={props.initialFilters}
          search={props.initialFilters.search}
          featured={props.initialFeatured}
          rows={props.initialRows}
          totalPages={props.initialTotalPages}
          allTags={props.allTags}
          onSearchChange={noop}
          onTagToggle={noop}
          onReadingTimeSelect={noop}
          onSortChange={noop}
          onClearAll={noop}
          onPageLinkClick={noop}
        />
      }
    >
      <WritingListInteractive {...props} />
    </Suspense>
  )
}
