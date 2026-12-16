import { cache } from "react"

import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"

import { WritingList } from "@/components/sections/writing-list"
import { JsonLd } from "@/components/structured-data/json-ld"
import { getCachedPosts, getCachedSiteSettings } from "@/lib/data"
import { createMetadata } from "@/lib/metadata"
import { buildIdentity } from "@/lib/site-identity"
import { breadcrumbNode, collectionPageNode, graph } from "@/lib/structured-data"
import { defaultFilters, filterArchivePosts, tagArchivePath } from "@/lib/writing-archive"

const loadArchive = cache(async (segment: string, pageSegment?: string) => {
  let tag: string
  try {
    tag = decodeURIComponent(segment)
  } catch {
    notFound()
  }

  const page = pageSegment === undefined ? 1 : Number(pageSegment)
  if (!Number.isSafeInteger(page) || page < 1 || (pageSegment !== undefined && String(page) !== pageSegment)) notFound()

  const [posts, settings] = await Promise.all([getCachedPosts(), getCachedSiteSettings()])
  const filters = { ...defaultFilters, tags: [tag] }
  const archive = filterArchivePosts(posts, page, filters)
  if (!archive.count || page > archive.totalPages) notFound()
  const canonicalPath = tagArchivePath(tag, page)
  if (pageSegment === "1") permanentRedirect(canonicalPath)

  const identity = buildIdentity(settings)
  const title = page === 1 ? `Articles about ${tag}` : `Articles about ${tag} — Page ${page}`
  const description = `Browse ${archive.count} ${archive.count === 1 ? "article" : "articles"} about ${tag} by ${identity.name}.`
  return { archive, filters, posts, identity, tag, page, canonicalPath, title, description }
})

export async function generateTagArchiveMetadata(segment: string, pageSegment?: string): Promise<Metadata> {
  const { identity, tag, canonicalPath, title, description } = await loadArchive(segment, pageSegment)
  return createMetadata({ kind: "WRITING", title, description, keywords: [tag], path: canonicalPath, identity })
}

export async function renderTagArchive(segment: string, pageSegment?: string) {
  const { archive, filters, posts, identity, tag, page, canonicalPath, title, description } = await loadArchive(segment, pageSegment)
  const { featured, rows, totalPages, allTags } = archive
  return (
    <>
      <JsonLd
        data={graph([
          collectionPageNode(identity, {
            path: canonicalPath,
            name: title,
            description,
            type: "Blog",
            items: rows.map((post, i) => ({
              name: post.title,
              url: `${identity.url}/writing/${post.slug}`,
              description: post.excerpt ?? undefined,
              imageUrl: post.cover?.url ?? undefined,
              position: i + 1,
            })),
          }),
          breadcrumbNode(identity, [{ name: "Home", path: "/" }, { name: "Writing", path: "/writing" }, { name: tag }], canonicalPath),
        ])}
      />
      <WritingList
        allPosts={posts}
        initialFeatured={featured}
        initialRows={rows}
        initialTotalPages={totalPages}
        allTags={allTags}
        initialFilters={filters}
        initialPage={page}
      />
    </>
  )
}
