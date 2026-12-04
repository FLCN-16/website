import { Fragment } from "react"

import Link from "next/link"

import { FeaturedSwiper } from "@/components/writing/featured-swiper"
import { PostRow } from "@/components/writing/post-row"
import type { Post } from "@/lib/types"
import { archivePath, hasArchiveFilters, type WritingFilters } from "@/lib/writing-archive"

import { WritingListClient } from "./writing-list-client"

interface WritingListProps {
  posts: Post[]
  featuredPosts: Post[]
  page: number
  totalPages: number
  filters: WritingFilters
  allTags: string[]
}

export function WritingList({ posts, featuredPosts, page, totalPages, filters, allTags }: WritingListProps) {
  const chronological = !hasArchiveFilters(filters)
  return (
    <section className="pt-10 pb-20 md:pt-14 md:pb-28">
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
      <WritingListClient filters={filters} allTags={allTags} />
      {featuredPosts.length > 0 && (
        <div className="mt-10">
          <FeaturedSwiper posts={featuredPosts} />
        </div>
      )}
      {posts.length > 0 && (
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {featuredPosts.length > 0 && (
            <h2 className="col-span-full font-mono text-xs uppercase tracking-widest text-muted-foreground">All articles</h2>
          )}
          {posts.map((post, index) => {
            const year = post.publishedAt?.slice(0, 4) || "Undated"
            const previousYear = posts[index - 1]?.publishedAt?.slice(0, 4) || "Undated"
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
      {!posts.length && !featuredPosts.length && <p className="py-8 text-sm text-muted-foreground">No articles found.</p>}
      {totalPages > 1 && (
        <nav aria-label="Article archive pages" className="mt-10 flex flex-wrap items-center gap-6 border-t border-border pt-5 text-sm">
          {page > 1 && (
            <Link rel="prev" href={archivePath(page - 1, filters)}>
              ← Previous page
            </Link>
          )}
          <span className="text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link rel="next" href={archivePath(page + 1, filters)}>
              Next page →
            </Link>
          )}
        </nav>
      )}
    </section>
  )
}
