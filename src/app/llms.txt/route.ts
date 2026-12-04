import { NextResponse } from "next/server"

import { stack } from "@/content/stack"
import { getCachedPosts, getCachedProjects, getCachedSiteSettings, getCachedWorkEntries } from "@/lib/data"
import { buildLlmsTxt } from "@/lib/llms"
import { buildIdentity } from "@/lib/site-identity"

// Prerender and cache via Next.js ISR (revalidated on-demand by Payload hooks)
// so /llms.txt never times out against Lighthouse's 2s fetch limit on cold starts.
export const revalidate = false

export async function GET() {
  const [settings, workEntries, posts, projects] = await Promise.all([
    getCachedSiteSettings().catch(() => null),
    getCachedWorkEntries().catch(() => []),
    getCachedPosts().catch(() => []),
    getCachedProjects().catch(() => []),
  ])
  const identity = buildIdentity(settings)

  const body = buildLlmsTxt({
    identity,
    workEntries,
    posts,
    projects,
    disciplines: stack.disciplines,
  })

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
    },
  })
}
