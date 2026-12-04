"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import dynamic from "next/dynamic"
import { useSearchParams } from "next/navigation"

import { useQuery } from "@tanstack/react-query"

import { ChipFilters, type ReadingTime, type SortOption } from "@/components/writing/chip-filters"
import { PostRow } from "@/components/writing/post-row"
import { trackEvent } from "@/lib/analytics"
import type { Post } from "@/lib/types"

const INITIAL_COUNT = 9
const PAGE_SIZE = 6

const FeaturedSwiper = dynamic(
  () =>
    import("@/components/writing/featured-swiper").then((m) => ({
      default: m.FeaturedSwiper,
    })),
  { ssr: false, loading: () => null },
)

interface WritingListClientProps {
  initialPosts: Post[]
  featuredPosts: Post[]
  allTags: string[]
}

async function fetchPostsRemote(search: string, singleTag: string): Promise<Post[]> {
  const qs = new URLSearchParams()
  qs.set("where[status][equals]", "published")
  qs.set("limit", "50")
  qs.set("sort", "-publishedAt")
  qs.set("depth", "1")
  if (search) {
    qs.set("where[or][0][title][contains]", search)
    qs.set("where[or][1][excerpt][contains]", search)
  }
  if (singleTag) qs.set("where[tags][equals]", singleTag)

  const res = await fetch(`/api/posts?${qs.toString()}`)
  if (!res.ok) throw new Error("Failed to fetch posts")
  const data = await res.json()
  return data.docs as Post[]
}

function applyLocalFilters(posts: Post[], tags: string[], readingTime: ReadingTime | null): Post[] {
  const selectedTagSet = new Set(tags)

  return posts.filter((post) => {
    if (tags.length > 0) {
      const postTags = post.tags ?? []
      if (!postTags.some((tag) => selectedTagSet.has(tag))) return false
    }
    if (readingTime) {
      if (post.readingTime == null) return false
      const rt = post.readingTime
      if (readingTime === "short" && rt > 5) return false
      if (readingTime === "medium" && (rt <= 5 || rt > 15)) return false
      if (readingTime === "long" && rt <= 15) return false
    }
    return true
  })
}

function applySorting(posts: Post[], sort: SortOption): Post[] {
  const copy = [...posts]
  if (sort === "newest") copy.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
  if (sort === "oldest") copy.sort((a, b) => (a.publishedAt ?? "").localeCompare(b.publishedAt ?? ""))
  if (sort === "longest") copy.sort((a, b) => (b.readingTime ?? 0) - (a.readingTime ?? 0))
  if (sort === "shortest") copy.sort((a, b) => (a.readingTime ?? 0) - (b.readingTime ?? 0))
  return copy
}

function groupByYear(posts: Post[]): Array<{ year: string; posts: Post[] }> {
  const map = new Map<string, Post[]>()
  for (const post of posts) {
    const year = post.publishedAt ? new Date(post.publishedAt).getFullYear().toString() : "Unknown"
    if (!map.has(year)) map.set(year, [])
    map.get(year)!.push(post)
  }
  // Descending year order
  return Array.from(map.entries())
    .sort(([a], [b]) => {
      if (a === "Unknown") return 1
      if (b === "Unknown") return -1
      return b.localeCompare(a)
    })
    .map(([year, posts]) => ({ year, posts }))
}

export function WritingListClient({ initialPosts, featuredPosts, allTags }: WritingListClientProps) {
  const searchParams = useSearchParams()
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "")
  const [selectedTags, setSelectedTags] = useState<string[]>(() => searchParams.getAll("tag"))
  const [selectedReadingTime, setSelectedReadingTime] = useState<ReadingTime | null>(null)
  const [sort, setSort] = useState<SortOption>("newest")
  const [visibleCount, setVisibleCount] = useState(INITIAL_COUNT)
  const observerRef = useRef<IntersectionObserver | null>(null)

  const serverTag = selectedTags.length === 1 ? selectedTags[0] : ""
  const isServerFiltering = search.length > 0 || serverTag.length > 0

  const { data: serverPosts } = useQuery({
    queryKey: ["posts", search, serverTag],
    queryFn: () => fetchPostsRemote(search, serverTag),
    enabled: isServerFiltering,
    placeholderData: initialPosts,
  })

  useEffect(() => {
    if (!search) return
    const timer = setTimeout(() => {
      trackEvent({ event: "search", search_term: search })
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const rawPosts = isServerFiltering ? (serverPosts ?? initialPosts) : initialPosts
  const filtered = applyLocalFilters(rawPosts, selectedTags, selectedReadingTime)
  const sorted = applySorting(filtered, sort)

  // Exclude featured posts from the row list to avoid duplication
  const featuredIds = new Set(featuredPosts.map((p) => p.id))
  const rowPosts = featuredIds.size > 0 ? sorted.filter((p) => !featuredIds.has(p.id)) : sorted

  const visiblePosts = rowPosts.slice(0, visibleCount)
  const hasMore = visibleCount < rowPosts.length

  const sentinelRef = useCallback((node: HTMLDivElement | null) => {
    if (observerRef.current) observerRef.current.disconnect()
    if (!node) return
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((v) => v + PAGE_SIZE)
        }
      },
      { rootMargin: "300px" },
    )
    observerRef.current.observe(node)
  }, [])

  const isFiltering = search.length > 0 || selectedTags.length > 0 || selectedReadingTime !== null
  const grouped = useMemo(() => (isFiltering || sort !== "newest" ? null : groupByYear(visiblePosts)), [visiblePosts, isFiltering, sort])

  const activeFilterCount = selectedTags.length + (selectedReadingTime ? 1 : 0) + (search ? 1 : 0)

  const toggleTag = useCallback((tag: string) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
    trackEvent({ event: "filter_apply", filter_type: "tag", filter_value: tag })
  }, [])

  const clearAll = useCallback(() => {
    setSearch("")
    setSelectedTags([])
    setSelectedReadingTime(null)
    setSort("newest")
    setVisibleCount(INITIAL_COUNT)
  }, [])

  const handleReadingTimeSelect = useCallback((value: ReadingTime | null) => {
    setSelectedReadingTime(value)
    trackEvent({
      event: "filter_apply",
      filter_type: "reading_time",
      filter_value: value ?? "none",
    })
  }, [])

  const handleSortChange = useCallback((value: SortOption) => {
    setSort(value)
    trackEvent({
      event: "filter_apply",
      filter_type: "sort",
      filter_value: value,
    })
  }, [])

  return (
    <div>
      <ChipFilters
        search={search}
        allTags={allTags}
        selectedTags={selectedTags}
        selectedReadingTime={selectedReadingTime}
        sort={sort}
        activeFilterCount={activeFilterCount}
        onSearchChange={setSearch}
        onTagToggle={toggleTag}
        onReadingTimeSelect={handleReadingTimeSelect}
        onSortChange={handleSortChange}
        onClearAll={clearAll}
      />

      {/* Featured swiper — only when not actively filtering */}
      {!isFiltering && sort === "newest" && featuredPosts.length > 0 && (
        <div className="mt-10">
          <FeaturedSwiper posts={featuredPosts} />
        </div>
      )}

      <WritingPostList
        rowPosts={rowPosts}
        visiblePosts={visiblePosts}
        grouped={grouped}
        isFiltering={isFiltering}
        sort={sort}
        featuredPosts={featuredPosts}
        hasMore={hasMore}
        sentinelRef={sentinelRef}
      />
    </div>
  )
}

function WritingPostList({
  rowPosts,
  visiblePosts,
  grouped,
  isFiltering,
  sort,
  featuredPosts,
  hasMore,
  sentinelRef,
}: {
  rowPosts: Post[]
  visiblePosts: Post[]
  grouped: Array<{ year: string; posts: Post[] }> | null
  isFiltering: boolean
  sort: SortOption
  featuredPosts: Post[]
  hasMore: boolean
  sentinelRef: (node: HTMLDivElement | null) => void
}) {
  const showFeaturedHeading = !isFiltering && sort === "newest" && featuredPosts.length > 0

  return (
    <div className="mt-12">
      {rowPosts.length === 0 ? (
        <p className="font-mono text-sm text-muted-foreground py-8">No articles match your filters.</p>
      ) : grouped ? (
        <>
          {showFeaturedHeading && (
            <div className="flex items-center gap-4 mb-8">
              <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">All Articles</span>
              <div className="flex-1 h-px bg-border" />
            </div>
          )}
          {grouped.map(({ year, posts: yearPosts }, index) => (
            <div key={year} className="mb-12">
              {index > 0 && (
                <div className="flex items-center gap-4 mb-4">
                  <span className="font-mono text-sm font-semibold tabular-nums text-foreground/50">{year}</span>
                  <div className="flex-1 h-px bg-border" />
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                {yearPosts.map((post) => (
                  <PostRow key={post.id} post={post} />
                ))}
              </div>
            </div>
          ))}
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {visiblePosts.map((post) => (
            <PostRow key={post.id} post={post} />
          ))}
        </div>
      )}
      {hasMore && <div ref={sentinelRef} className="h-px" />}
    </div>
  )
}
