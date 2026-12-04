import type { Post } from "@/lib/types"

import { WritingListClient } from "./writing-list-client"

interface WritingListProps {
  allPosts: Post[]
  initialFeatured: Post[]
  initialRows: Post[]
  initialTotalPages: number
  allTags: string[]
}

export function WritingList({ allPosts, initialFeatured, initialRows, initialTotalPages, allTags }: WritingListProps) {
  return (
    <WritingListClient
      allPosts={allPosts}
      initialFeatured={initialFeatured}
      initialRows={initialRows}
      initialTotalPages={initialTotalPages}
      allTags={allTags}
    />
  )
}
