import { WritingList } from "@/components/sections/writing-list"
import { JsonLd } from "@/components/structured-data/json-ld"
import { getCachedPosts, getCachedSiteSettings } from "@/lib/data"
import { createMetadata } from "@/lib/metadata"
import { buildIdentity } from "@/lib/site-identity"
import { breadcrumbNode, collectionPageNode, graph } from "@/lib/structured-data"
import { defaultFilters, filterArchivePosts } from "@/lib/writing-archive"

export const revalidate = false

const description = "Articles and thoughts on frontend engineering, architecture, and building at scale."

export async function generateMetadata() {
  const settings = await getCachedSiteSettings()
  const identity = buildIdentity(settings)
  return createMetadata({
    kind: "WRITING",
    title: "Writing",
    description,
    path: "/writing",
    identity,
  })
}

export default async function WritingIndex() {
  const [posts, settings] = await Promise.all([getCachedPosts(), getCachedSiteSettings()])
  const identity = buildIdentity(settings)
  const { featured, rows, totalPages, allTags } = filterArchivePosts(posts, 1, defaultFilters)

  return (
    <>
      <JsonLd
        data={graph([
          collectionPageNode(identity, {
            path: "/writing",
            name: "Writing",
            description,
            type: "Blog",
            items: [...featured, ...rows].map((post, i) => ({
              name: post.title,
              url: `${identity.url}/writing/${post.slug}`,
              description: post.excerpt ?? undefined,
              imageUrl: post.cover?.url ?? undefined,
              position: i + 1,
            })),
          }),
          breadcrumbNode(
            identity,
            [
              { name: "Home", path: "/" },
              { name: "Writing", path: "/writing" },
            ],
            "/writing",
          ),
        ])}
      />
      <WritingList allPosts={posts} initialFeatured={featured} initialRows={rows} initialTotalPages={totalPages} allTags={allTags} />
    </>
  )
}
