import type { Metadata } from "next"

import { generateTagArchiveMetadata, renderTagArchive } from "../tag-archive"

interface TagPageProps {
  params: Promise<{ tag: string }>
}

export const revalidate = false
export const dynamicParams = true

// Generate each archive on first request and reuse it until the posts cache changes.
export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: TagPageProps): Promise<Metadata> {
  const { tag } = await params
  return generateTagArchiveMetadata(tag)
}

export default async function TagArchivePage({ params }: TagPageProps) {
  const { tag } = await params
  return renderTagArchive(tag)
}
