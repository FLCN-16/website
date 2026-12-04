"use client"

import { useEffect, useRef } from "react"

import { trackEvent } from "@/lib/analytics"

const MILESTONES = [25, 50, 75, 100] as const

interface ReadingProgressProps {
  slug?: string
}

export function ReadingProgress({ slug }: ReadingProgressProps) {
  const barRef = useRef<HTMLProgressElement>(null)

  useEffect(() => {
    let rafId: number | null = null
    const fired = new Set<number>()

    function onScroll() {
      if (rafId !== null) return
      rafId = requestAnimationFrame(() => {
        rafId = null
        const el = document.documentElement
        const total = el.scrollHeight - el.clientHeight
        const pct = total > 0 ? (el.scrollTop / total) * 100 : 0
        if (barRef.current) {
          barRef.current.value = pct
        }
        if (slug) {
          for (const milestone of MILESTONES) {
            if (pct >= milestone && !fired.has(milestone)) {
              fired.add(milestone)
              trackEvent({ event: "post_read_milestone", slug, milestone })
            }
          }
        }
      })
    }

    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [slug])

  return (
    <progress
      ref={barRef}
      aria-label="Reading progress"
      value={0}
      max={100}
      className="fixed top-0 left-0 z-50 h-[2px] w-full appearance-none border-0 [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary"
    />
  )
}
