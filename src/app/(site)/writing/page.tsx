import { notFound } from "next/navigation"

import { WritingList } from "@/components/sections/writing-list"
import { JsonLd } from "@/components/structured-data/json-ld"
import { findWritingPage, getCachedPosts, getCachedSiteSettings, getCachedWritingPage } from "@/lib/data"
import { createMetadata } from "@/lib/metadata"
import { buildIdentity } from "@/lib/site-identity"
import { breadcrumbNode, collectionPageNode, graph } from "@/lib/structured-data"
import { type ArchiveParams, archivePath, hasArchiveFilters, readArchiveParams } from "@/lib/writing-archive"

const description = "Articles and thoughts on frontend engineering, architecture, and building at scale."
type Props = { searchParams: Promise<ArchiveParams> }

export async function generateMetadata({ searchParams }: Props) {
  const [params, settings] = await Promise.all([searchParams, getCachedSiteSettings()])
  const { page, filters } = readArchiveParams(params)
  if (!page) notFound()
  const filtered = hasArchiveFilters(filters)
  return {
    ...createMetadata({
      kind: "WRITING",
      title: page === 1 ? "Writing" : `Writing — Page ${page}`,
      description,
      path: archivePath(page, filters),
      identity: buildIdentity(settings),
    }),
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  }
}

export default async function WritingIndex({ searchParams }: Props) {
  const { page, filters } = readArchiveParams(await searchParams)
  if (!page) notFound()
  const [recent, settings] = await Promise.all([getCachedPosts(), getCachedSiteSettings()])
  const filtered = hasArchiveFilters(filters)
  const pinned = recent.filter((post) => post.featured && post.cover)
  const highlights = pinned.length ? pinned.slice(0, 5) : recent.filter((post) => post.cover).slice(0, 1)
  const archive = filtered
    ? await findWritingPage(page, filters)
    : await getCachedWritingPage(
        page,
        highlights.map((post) => post.id),
      )
  if (page > 1 && !archive.posts.length) notFound()
  const identity = buildIdentity(settings)
  const path = archivePath(page, filters)
  const name = page === 1 ? "Writing" : `Writing — Page ${page}`
  const featured = !filtered && page === 1 ? highlights : []
  const rows = archive.posts
  const tags = [...new Set([...filters.tags, ...recent.flatMap((post) => post.tags ?? [])])].sort()

  return (
    <>
      <JsonLd
        data={graph([
          collectionPageNode(identity, {
            path,
            name,
            description,
            type: "Blog",
            items: [...featured, ...rows].map((post, i) => ({
              name: post.title,
              url: `${identity.url}/writing/${post.slug}`,
              position: i + 1,
            })),
          }),
          breadcrumbNode(
            identity,
            [{ name: "Home", path: "/" }, { name: "Writing", path: "/writing" }, ...(page > 1 ? [{ name: `Page ${page}` }] : [])],
            path,
          ),
        ])}
      />
      <WritingList posts={rows} featuredPosts={featured} page={page} totalPages={archive.totalPages} filters={filters} allTags={tags} />
    </>
  )
}
