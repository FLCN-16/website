import type { Post } from "@/lib/types"
import { defaultFilters, type WritingFilters } from "@/lib/writing-archive"

import { WritingListClient } from "./writing-list-client"

interface WritingListProps {
  allPosts: Post[]
  initialFeatured: Post[]
  initialRows: Post[]
  initialTotalPages: number
  allTags: string[]
  initialFilters?: WritingFilters
  initialPage?: number
}

export function WritingList({
  allPosts,
  initialFeatured,
  initialRows,
  initialTotalPages,
  allTags,
  initialFilters = defaultFilters,
  initialPage = 1,
}: WritingListProps) {
  return (
    <WritingListClient
      allPosts={allPosts}
      initialFeatured={initialFeatured}
      initialRows={initialRows}
      initialTotalPages={initialTotalPages}
      allTags={allTags}
      initialFilters={initialFilters}
      initialPage={initialPage}
    />
  )
}
