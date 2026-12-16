"use client"

import { useEffect, useRef, useState } from "react"

import type { Heading } from "@/lib/lexical-headings"
import {
  contentPositionForOffset,
  currentHeadingIndex,
  focusOffset,
  tickCenter,
  tickCount,
  tickStyle,
  TOC_ROW_HEIGHT,
} from "@/lib/toc-ruler"
import { cn } from "@/lib/utils"

/** Slack below the heading's anchor offset, so a clicked heading counts as current despite sub-pixel rounding. */
const READING_LINE_TOLERANCE = 8
const ARTICLE_BODY_ID = "post-body"

interface PostTocProps {
  headings: Heading[]
}

/** Viewport-space measurements the ruler needs, taken fresh on every use. */
interface ArticleGeometry {
  headingTops: number[]
  contentBottom: number
  readingLine: number
}

/**
 * Measures the headings and article body. Returns `null` when any heading is
 * missing from the DOM — one gap would shift every row after it.
 */
function measureArticle(headings: Heading[]): ArticleGeometry | null {
  const elements = headings.flatMap(({ id }) => {
    const el = document.getElementById(id)
    return el ? [el] : []
  })
  if (elements.length === 0 || elements.length !== headings.length) return null

  // Where a heading comes to rest after its TOC link is clicked
  const anchorOffset = parseFloat(getComputedStyle(elements[0]).scrollMarginTop) || 0
  const body = document.getElementById(ARTICLE_BODY_ID) ?? document.documentElement

  return {
    headingTops: elements.map((el) => el.getBoundingClientRect().top),
    contentBottom: body.getBoundingClientRect().bottom,
    readingLine: anchorOffset + READING_LINE_TOLERANCE,
  }
}

export function PostToc({ headings }: PostTocProps) {
  const [activeId, setActiveId] = useState<string>("")
  const activeRef = useRef<HTMLAnchorElement | null>(null)
  const tickRefs = useRef<(HTMLDivElement | null)[]>([])
  const isScrubbing = useRef(false)

  // Scrubbing: point at the ruler and the page scrolls so the ruler peaks
  // there. Instant, not smooth — the page has to keep up with the pointer.
  function scrubTo(ruler: HTMLElement, clientY: number) {
    const geometry = measureArticle(headings)
    if (!geometry) return
    const offset = clientY - ruler.getBoundingClientRect().top
    const target = contentPositionForOffset(offset, geometry.headingTops, geometry.contentBottom)
    if (target === null) return
    window.scrollBy({ top: target - geometry.readingLine, behavior: "instant" })
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    isScrubbing.current = true
    scrubTo(e.currentTarget, e.clientY)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (isScrubbing.current) scrubTo(e.currentTarget, e.clientY)
  }

  function handlePointerEnd() {
    isScrubbing.current = false
  }

  // Derive whether the stored activeId belongs to the current headings list.
  // When headings change (new post), no heading matches and effectiveId is "".
  const effectiveId = headings.some((h) => h.id === activeId) ? activeId : ""

  // Ruler and active link share one reading line, so they can never disagree.
  // The ruler is scroll-linked, so tick styles are written straight to the DOM
  // instead of through React state; only the active heading id is state.
  useEffect(() => {
    if (headings.length < 3) return
    let rafId: number | null = null

    function paint() {
      rafId = null
      const geometry = measureArticle(headings)
      const focus = geometry ? focusOffset(geometry.headingTops, geometry.contentBottom, geometry.readingLine) : null
      const current = geometry ? currentHeadingIndex(geometry.headingTops, geometry.readingLine) : -1
      setActiveId(headings[current]?.id ?? "")

      tickRefs.current.forEach((tick, i) => {
        if (!tick) return
        const { opacity, scale } = tickStyle(tickCenter(i), focus)
        tick.style.opacity = String(opacity)
        tick.style.transform = scale === 1 ? "" : `scaleX(${scale})`
      })
    }

    function schedule() {
      if (rafId === null) rafId = requestAnimationFrame(paint)
    }

    paint()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [headings])

  // Scroll active item into view within the TOC
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [effectiveId])

  if (headings.length < 3) return null

  return (
    <nav aria-label="Table of contents" className="select-none">
      <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground mb-4">On this page</p>

      <div className="relative">
        {/* Ruler — a pointer-only scrubber: click to jump, drag to scroll. Hidden
            from assistive tech because the links beside it reach every section
            by keyboard and screen reader. */}
        <div
          aria-hidden="true"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          className="absolute left-0 top-0 w-8 cursor-grab touch-none active:cursor-grabbing"
          style={{ height: headings.length * TOC_ROW_HEIGHT }}
        >
          {Array.from({ length: tickCount(headings.length) }, (_, i) => (
            <div
              key={i}
              ref={(el) => {
                tickRefs.current[i] = el
              }}
              className="absolute left-0 h-px w-3 origin-left bg-foreground opacity-10"
              style={{ top: tickCenter(i) }}
            />
          ))}
        </div>

        <ul className="flex flex-col pl-9 w-full">
          {headings.map(({ id, text, level }) => {
            const isActive = effectiveId === id
            return (
              <li key={id} style={{ height: TOC_ROW_HEIGHT }} className="flex items-center">
                <a
                  ref={isActive ? activeRef : null}
                  href={`#${id}`}
                  className={cn(
                    "block font-mono text-xs leading-none transition-colors duration-200 truncate w-full",
                    level === 3 && "pl-3 text-[11px]",
                    isActive ? "text-foreground font-medium" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {text}
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </nav>
  )
}
