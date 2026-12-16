import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import { isConsentRequiredCountry } from "./lib/consent-regions"
import { getLlmPostSlug } from "./lib/llm-request"
import { tagArchivePath } from "./lib/writing-archive"

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Resolve the visitor's country from Vercel's geo header (cf-ipcountry as fallback
  // for environments fronted by Cloudflare). Unknown country defaults to required.
  const country = request.headers.get("x-vercel-ip-country") ?? request.headers.get("cf-ipcountry")
  const required = isConsentRequiredCountry(country)
  const isPostPath = /^\/writing\/[^/]+$/.test(pathname)

  /**
   * Stamp a JS-readable cookie that tells the client banner whether to auto-show.
   * maxAge of 180 days prevents re-showing on browser-close for non-required regions.
   * Set only in middleware — never in a Server Component / route handler — so the
   * shared Full Route Cache entry stays region-agnostic.
   */
  function finalizeBrowserResponse(response: NextResponse): NextResponse {
    if (isPostPath) {
      response.headers.set("Vary", "Accept, User-Agent")
    }
    response.cookies.set("flcn-consent-required", required ? "1" : "0", {
      path: "/",
      sameSite: "lax",
      httpOnly: false,
      maxAge: 60 * 60 * 24 * 180, // 180 days
    })
    return response
  }

  // Skip maintenance page, admin, API, and Next.js internals entirely
  if (
    pathname.startsWith("/maintenance") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next")
  ) {
    return NextResponse.next()
  }

  // Serve cached Markdown directly at /writing/<slug> for LLM / AI agent requests
  // while keeping browsers and search/social crawlers on the HTML page.
  const llmPostSlug = getLlmPostSlug(request)
  if (llmPostSlug) {
    const url = request.nextUrl.clone()
    url.pathname = `/writing-md/${llmPostSlug}`
    const response = NextResponse.rewrite(url)
    response.headers.set("Vary", "Accept, User-Agent")
    return response
  }

  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
    if (siteUrl && !request.cookies.get("payload-token")) {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 1500)
      try {
        const res = await fetch(`${siteUrl}/api/globals/site-settings`, {
          signal: controller.signal,
          next: { revalidate: 60 },
        })
        if (res.ok) {
          const settings = await res.json()
          const mm = settings?.maintenanceMode as { enabled?: boolean | null } | null | undefined
          if (mm?.enabled) {
            // Maintenance page doesn't need the banner cookie
            return NextResponse.redirect(new URL("/maintenance", request.url))
          }
        }
      } finally {
        clearTimeout(timeout)
      }
    }
  } catch {
    // CMS unreachable or timed out — fail open
  }

  // Keep the historical ?tag= URLs working while moving single-tag archives
  // to stable paths. Preserve attribution parameters across the redirect.
  if (pathname === "/writing") {
    const params = request.nextUrl.searchParams
    const rawTags = params.getAll("tag").filter(Boolean)
    const tags = [...new Set(rawTags)]
    const pageValues = params.getAll("page")
    const pageCandidate = pageValues.length === 1 && /^[1-9]\d*$/.test(pageValues[0]) ? Number(pageValues[0]) : null
    const page = pageCandidate !== null && Number.isSafeInteger(pageCandidate) ? pageCandidate : null
    const allowedParams = [...params.keys()].every((key) => {
      const normalized = key.toLowerCase()
      return (
        normalized === "tag" ||
        normalized === "page" ||
        normalized === "from" ||
        normalized === "ref" ||
        normalized === "gclid" ||
        normalized === "fbclid" ||
        normalized.startsWith("utm_")
      )
    })
    const pageIsValid = pageValues.length === 0 || (page !== null && pageValues.length === 1)

    if (tags.length === 1 && allowedParams && pageIsValid) {
      const destination = request.nextUrl.clone()
      destination.pathname = tagArchivePath(tags[0], page ?? 1)
      destination.searchParams.delete("tag")
      destination.searchParams.delete("page")
      return finalizeBrowserResponse(NextResponse.redirect(destination, 308))
    }
  }

  return finalizeBrowserResponse(NextResponse.next())
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|robots\\.txt|llms\\.txt|llms-full\\.txt|feed\\.xml|sitemap|writing-md/).*)"],
}
