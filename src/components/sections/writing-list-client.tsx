"use client"

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react"

import { useRouter } from "next/navigation"

import { ChipFilters } from "@/components/writing/chip-filters"
import { trackEvent } from "@/lib/analytics"
import { archivePath, defaultFilters, type WritingFilters } from "@/lib/writing-archive"

export function WritingListClient({ filters, allTags }: { filters: WritingFilters; allTags: string[] }) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [active, setActive] = useOptimistic(filters)
  const [typedSearch, setTypedSearch] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  function navigate(next: WritingFilters) {
    clearTimeout(timer.current)
    startTransition(() => {
      setTypedSearch(null)
      setActive(next)
      router.replace(archivePath(1, next), { scroll: false })
    })
  }

  const search = typedSearch ?? active.search
  const current = { ...active, search }

  return (
    <ChipFilters
      search={search}
      allTags={allTags}
      selectedTags={active.tags}
      selectedReadingTime={active.readingTime}
      sort={active.sort}
      activeFilterCount={active.tags.length + Number(!!active.readingTime) + Number(!!search)}
      onSearchChange={(value) => {
        setTypedSearch(value)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => {
          if (value.trim()) trackEvent({ event: "search", search_term: value.trim() })
          navigate({ ...active, search: value.trim() })
        }, 300)
      }}
      onTagToggle={(tag) => {
        trackEvent({ event: "filter_apply", filter_type: "tag", filter_value: tag })
        navigate({ ...current, tags: active.tags.includes(tag) ? active.tags.filter((t) => t !== tag) : [...active.tags, tag] })
      }}
      onReadingTimeSelect={(readingTime) => {
        trackEvent({ event: "filter_apply", filter_type: "reading_time", filter_value: readingTime ?? "none" })
        navigate({ ...current, readingTime })
      }}
      onSortChange={(sort) => {
        trackEvent({ event: "filter_apply", filter_type: "sort", filter_value: sort })
        navigate({ ...current, sort })
      }}
      onClearAll={() => navigate(defaultFilters)}
    />
  )
}
