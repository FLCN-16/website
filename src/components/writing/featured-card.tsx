import Image from "next/image"
import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import type { Post } from "@/lib/types"
import { cn } from "@/lib/utils"

function formatDate(iso?: string | null) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })
}

interface FeaturedCardProps {
  post: Post
  preload?: boolean
  wide?: boolean
  className?: string
}

export function FeaturedCard({ post, wide = false, preload = false, className }: FeaturedCardProps) {
  return (
    <Link
      href={`/writing/${post.slug}`}
      className={cn(
        "group relative block overflow-hidden border border-border transition-colors duration-200 hover:border-foreground/25",
        className,
      )}
    >
      {post.cover ? (
        <>
          {/* Full-width hero image */}
          <div
            className={cn("relative overflow-hidden bg-muted", wide ? "aspect-[4/3] md:aspect-[21/9]" : "aspect-[4/3] md:aspect-[16/9]")}
          >
            <Image
              src={post.cover.url}
              alt={post.cover.alt ?? post.title}
              fill
              quality={70}
              sizes="(min-width: 1392px) 1056px, (min-width: 1024px) calc(100vw - 336px), (min-width: 768px) calc(100vw - 96px), calc(100vw - 48px)"
              className="object-cover"
              preload={preload}
            />
            {/* Gradient overlay — md and up only */}
            <div className="absolute inset-0 hidden md:block bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

            {/* Content overlay — md and up only */}
            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 lg:p-10 hidden md:block">
              {/* Featured chip */}
              <p className="mb-3 font-mono text-xs text-white/80">Featured</p>

              <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h2 className="font-sans text-2xl md:text-3xl lg:text-4xl font-semibold tracking-tight leading-tight text-white mb-2 line-clamp-2">
                    {post.title}
                  </h2>
                  {post.excerpt && (
                    <div className="hidden md:block">
                      <p className="text-sm text-white/65 leading-relaxed line-clamp-3 max-w-2xl">{post.excerpt}</p>
                    </div>
                  )}
                </div>

                {/* Meta — right-aligned on desktop */}
                <div className="flex md:flex-col md:items-end gap-3 shrink-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-xs text-white/55">{formatDate(post.publishedAt)}</span>
                    {post.readingTime && (
                      <>
                        <span className="text-white/35 text-xs">·</span>
                        <span className="font-mono text-xs text-white/55">{post.readingTime} min read</span>
                      </>
                    )}
                  </div>

                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {post.tags.slice(0, 2).map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="font-mono text-xs bg-white/10 text-white/75 border border-white/15 hover:bg-white/20 md:hidden"
                        >
                          {tag}
                        </Badge>
                      ))}
                      {post.tags.slice(0, 3).map((tag) => (
                        <Badge
                          key={`md-${tag}`}
                          variant="secondary"
                          className="hidden md:inline-flex font-mono text-xs bg-white/10 text-white/75 border border-white/15 hover:bg-white/20"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Stacked caption below the image — mobile only */}
          <div className="md:hidden bg-card p-5">
            {/* Featured chip */}
            <p className="mb-2 font-mono text-xs text-muted-foreground">Featured</p>

            <h2 className="font-sans text-xl font-semibold tracking-tight leading-tight text-foreground mb-2 line-clamp-2">{post.title}</h2>

            <div className="flex flex-wrap items-center gap-1.5 mb-3">
              <span className="font-mono text-xs text-muted-foreground">{formatDate(post.publishedAt)}</span>
              {post.readingTime && (
                <>
                  <span className="text-muted-foreground/40 text-xs">·</span>
                  <span className="font-mono text-xs text-muted-foreground">{post.readingTime} min read</span>
                </>
              )}
            </div>

            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {post.tags.slice(0, 2).map((tag) => (
                  <Badge key={tag} variant="secondary" className="font-mono text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        /* Fallback — no cover image */
        <div className="flex flex-col gap-5 p-6 md:p-8 bg-card">
          <p className="font-mono text-xs text-muted-foreground">Featured</p>
          <div>
            <h2 className="font-sans text-2xl md:text-3xl font-semibold tracking-tight leading-tight group-hover:text-primary-ink transition-colors duration-200 line-clamp-2">
              {post.title}
            </h2>
          </div>
          {post.excerpt && (
            <div>
              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">{post.excerpt}</p>
            </div>
          )}
          <div className="flex items-center gap-1.5 pt-4 border-t border-border/60">
            <span className="font-mono text-xs text-muted-foreground">{formatDate(post.publishedAt)}</span>
            {post.readingTime && (
              <>
                <span className="text-muted-foreground/40 text-xs">·</span>
                <span className="font-mono text-xs text-muted-foreground">{post.readingTime} min read</span>
              </>
            )}
          </div>

          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {post.tags.slice(0, 2).map((tag) => (
                <Badge key={tag} variant="secondary" className="font-mono text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          <span className="font-mono text-xs text-primary-ink mt-1">Read article →</span>
        </div>
      )}
    </Link>
  )
}
