import type { Metadata } from "next"
import { draftMode } from "next/headers"
import { notFound } from "next/navigation"

import { RichText } from "@payloadcms/richtext-lexical/react"

import { RefreshRouteOnSaveClient } from "@/components/refresh-route-on-save"
import { WritingPost } from "@/components/sections/writing-post"
import { JsonLd } from "@/components/structured-data/json-ld"
import { PostFaqs } from "@/components/writing/post-faqs"
import { richTextConverters } from "@/components/writing/richtext-converters"
import { getCachedAdjacentPosts, getCachedPost, getCachedSiteSettings, getPreviewPost } from "@/lib/data"
import { extractHeadings } from "@/lib/lexical-headings"
import { createMetadata, resolveMetaImage } from "@/lib/metadata"
import { getPayloadClient } from "@/lib/payload"
import { normalizeTags, resolvePostCover } from "@/lib/posts"
import { buildIdentity } from "@/lib/site-identity"
import { blogPostingNode, breadcrumbNode, graph, webPageNode } from "@/lib/structured-data"

interface PostPageProps {
  params: Promise<{ slug: string }>
}

export const revalidate = false
export const dynamicParams = true

export async function generateStaticParams() {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: "posts",
    where: { status: { equals: "published" } },
    limit: 1000,
    depth: 0,
  })
  return result.docs.map((doc) => ({ slug: String(doc.slug) }))
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const [{ slug }, { isEnabled: draft }] = await Promise.all([params, draftMode()])
  const [post, settings] = await Promise.all([draft ? getPreviewPost(slug) : getCachedPost(slug), getCachedSiteSettings()])
  if (!post) notFound()
  const identity = buildIdentity(settings)
  return createMetadata({
    kind: "WRITING",
    title: post.meta?.title || post.title,
    description: (post.meta?.description || post.excerpt) ?? undefined,
    image: resolveMetaImage(post.meta?.image) ?? resolveMetaImage(post.cover),
    path: `/writing/${slug}`,
    article: {
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt,
      tags: normalizeTags(post.tags),
    },
    identity,
  })
}

export default async function PostPage({ params }: PostPageProps) {
  const [{ slug }, { isEnabled: draft }] = await Promise.all([params, draftMode()])

  const post = draft ? await getPreviewPost(slug) : await getCachedPost(slug)
  if (!post) notFound()

  const tags = normalizeTags(post.tags)

  const [settings, adjacent] = await Promise.all([getCachedSiteSettings().catch(() => null), getCachedAdjacentPosts(slug)])

  const identity = buildIdentity(settings)

  const coverResolved = resolvePostCover(post.cover)

  const imageUrl = coverResolved?.url || resolveMetaImage(post.meta?.image)?.url

  const crumbId = `${identity.url}/writing/${slug}#breadcrumb`

  return (
    <>
      <JsonLd
        data={graph([
          blogPostingNode(identity, {
            title: post.title,
            slug,
            excerpt: post.excerpt,
            meta: post.meta,
            imageUrl,
            tags,
            publishedAt: post.publishedAt ?? undefined,
            updatedAt: post.updatedAt,
          }),
          webPageNode(identity, {
            path: `/writing/${slug}`,
            name: post.title,
            description: (post.meta?.description || post.excerpt) ?? undefined,
            imageUrl,
            breadcrumbId: crumbId,
          }),
          breadcrumbNode(
            identity,
            [{ name: "Home", path: "/" }, { name: "Writing", path: "/writing" }, { name: post.title }],
            `/writing/${slug}`,
          ),
        ])}
      />
      {draft && <RefreshRouteOnSaveClient serverURL={process.env.NEXT_PUBLIC_SITE_URL ?? ""} />}
      <WritingPost
        commentsPostId={draft ? undefined : post.id}
        slug={slug}
        title={post.title}
        publishedAt={post.publishedAt ?? undefined}
        readingTime={post.readingTime ?? undefined}
        author={identity.name}
        tags={tags}
        headings={extractHeadings(post.body)}
        cover={coverResolved}
        prev={adjacent.prev}
        next={adjacent.next}
      >
        <RichText data={post.body as Parameters<typeof RichText>[0]["data"]} converters={richTextConverters} />
        <PostFaqs faqs={post.faqs} />
      </WritingPost>
    </>
  )
}
