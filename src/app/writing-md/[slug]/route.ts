import { NextResponse } from "next/server"

import { getCachedPost, getCachedSiteSettings } from "@/lib/data"
import { getPayloadClient } from "@/lib/payload"
import { buildPostMarkdown } from "@/lib/post-markdown"
import { buildIdentity } from "@/lib/site-identity"

// Prerender and cache via Next.js ISR (revalidated on-demand by Payload hooks).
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

interface PostMarkdownRouteContext {
  params: Promise<{ slug: string }>
}

export async function GET(_request: Request, { params }: PostMarkdownRouteContext) {
  const { slug } = await params
  const [post, settings] = await Promise.all([getCachedPost(slug), getCachedSiteSettings().catch(() => null)])

  if (!post) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
      },
    })
  }

  const identity = buildIdentity(settings)
  const baseUrl = (identity.url || "https://example.com").replace(/\/+$/, "")
  const markdown = buildPostMarkdown({ post, identity })

  return new NextResponse(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
      Vary: "Accept, User-Agent",
      Link: `<${baseUrl}/writing/${slug}>; rel="canonical"`,
    },
  })
}
