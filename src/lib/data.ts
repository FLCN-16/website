import { unstable_cache } from "next/cache"

import type { Where } from "payload"

import { CACHE_TAGS } from "./cache-tags"
import { getPayloadClient } from "./payload"
import { mapPayloadPost, normalizeTags } from "./posts"
import type { CertificationEntry, EducationEntry, Post, ProjectEntry, TimelineEntry, WorkEntry } from "./types"

// ─── Posts ────────────────────────────────────────────────────────────────────

export interface RawPostDoc {
  id: string
  title: string
  slug: string
  excerpt?: string | null
  featured?: boolean | null
  publishedAt?: string | null
  readingTime?: number | null
  cover?: {
    url: string
    width?: number | null
    height?: number | null
    alt?: string | null
  } | null
  // string[] after the tags migration; Array<{ tag }> for docs not yet migrated
  tags?: Array<string | { tag?: string | null }> | null
  body?: unknown
  faqs?: Array<{ id?: string | null; question: string; answer: string }> | null
  updatedAt: string
  meta?: {
    title?: string | null
    description?: string | null
    image?: { url?: string | null } | string | null
  } | null
}

const postCardFields = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  cover: true,
  publishedAt: true,
  readingTime: true,
  tags: true,
  featured: true,
  status: true,
} as const

const _getCachedPosts = unstable_cache(
  async (): Promise<Post[]> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "posts",
      where: { status: { equals: "published" } },
      sort: "-publishedAt",
      limit: 0,
      pagination: false,
      depth: 1,
      select: postCardFields,
    })
    return result.docs.map((d) => mapPayloadPost(d as unknown as RawPostDoc))
  },
  ["posts"],
  { tags: [CACHE_TAGS.posts], revalidate: false },
)

export async function getCachedPosts(): Promise<Post[]> {
  return _getCachedPosts()
}

const _getCachedFeaturedPost = unstable_cache(
  async (): Promise<Post | null> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "posts",
      where: { and: [{ status: { equals: "published" } }, { featured: { equals: true } }] },
      sort: "-publishedAt",
      limit: 1,
      depth: 1,
      select: postCardFields,
    })
    return result.docs[0] ? mapPayloadPost(result.docs[0] as unknown as RawPostDoc) : null
  },
  ["featured-post"],
  { tags: [CACHE_TAGS.posts], revalidate: false },
)

export async function getCachedFeaturedPost(): Promise<Post | null> {
  return _getCachedFeaturedPost()
}

const _getCachedPost = unstable_cache(
  async (slug: string): Promise<RawPostDoc | null> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "posts",
      where: {
        and: [{ slug: { equals: slug } }, { status: { equals: "published" } }],
      } as Where,
      limit: 1,
      depth: 1,
    })
    return (result.docs[0] as unknown as RawPostDoc) ?? null
  },
  ["post"],
  { tags: [CACHE_TAGS.posts], revalidate: false },
)

export const getCachedPost = (slug: string) => _getCachedPost(slug)

const _getCachedRelatedPosts = unstable_cache(
  async (postSlug: string, tags: string[]): Promise<Post[]> => {
    const payload = await getPayloadClient()

    if (tags.length) {
      const result = await payload.find({
        collection: "posts",
        where: {
          and: [{ status: { equals: "published" } }, { slug: { not_equals: postSlug } }, { tags: { in: tags } }],
        } as Where,
        sort: "-publishedAt",
        limit: 6,
        depth: 1,
        select: postCardFields,
      })
      const docs = result.docs.map((d) => mapPayloadPost(d as unknown as RawPostDoc))
      if (docs.length >= 6) return docs

      const existing = new Set(docs.map((d) => d.slug))
      existing.add(postSlug)
      const recent = await _fetchRecentPosts(postSlug, existing)
      return [...docs, ...recent].slice(0, 6)
    }

    return _fetchRecentPosts(postSlug)
  },
  ["related-posts"],
  { tags: [CACHE_TAGS.posts], revalidate: false },
)

export async function getCachedRelatedPosts(postSlug: string, tags: string[]): Promise<Post[]> {
  const sortedTags = [...tags].sort()
  return _getCachedRelatedPosts(postSlug, sortedTags)
}

export async function getCachedAdjacentPosts(slug: string): Promise<{ prev: Post | null; next: Post | null }> {
  const posts = await getCachedPosts()
  const idx = posts.findIndex((p) => p.slug === slug)
  if (idx === -1) return { prev: null, next: null }
  // posts are sorted -publishedAt (newest first)
  // "next" = newer = lower index; "prev" = older = higher index
  const next = idx > 0 ? posts[idx - 1] : null
  const prev = idx < posts.length - 1 ? posts[idx + 1] : null
  return { prev, next }
}

async function _fetchRecentPosts(excludeSlug: string, excludeSlugs?: Set<string>): Promise<Post[]> {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: "posts",
    where: {
      and: [{ status: { equals: "published" } }, { slug: { not_equals: excludeSlug } }],
    } as Where,
    sort: "-publishedAt",
    limit: 6,
    depth: 1,
    select: postCardFields,
  })
  const all = result.docs.map((d) => mapPayloadPost(d as unknown as RawPostDoc))
  if (!excludeSlugs) return all.slice(0, 6)
  return all.filter((p) => !excludeSlugs.has(p.slug)).slice(0, 6)
}

const _getSitemapPosts = unstable_cache(
  async () => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "posts",
      where: { status: { equals: "published" } },
      sort: "-publishedAt",
      limit: 0,
      pagination: false,
      select: { slug: true, publishedAt: true, updatedAt: true, tags: true },
      depth: 0,
    })
    return (result.docs as unknown as RawPostDoc[]).map((d) => ({
      slug: d.slug,
      tags: normalizeTags(d.tags),
      publishedAt: d.publishedAt ?? null,
      updatedAt: d.updatedAt,
    }))
  },
  ["sitemap-posts-with-tags"],
  { tags: [CACHE_TAGS.posts], revalidate: false },
)

export async function getSitemapPosts() {
  return _getSitemapPosts()
}

// ─── Work ─────────────────────────────────────────────────────────────────────

interface RawWorkDoc {
  id: string
  title: string
  slug: string
  category?: string | null
  ord?: string | null
  description?: string | null
  tags?: Array<{ tag?: string | null }> | null
  briefing?: {
    problem?: string | null
    approach?: Array<{ step?: string | null }> | null
    impact?: string | null
    quote?: string | null
  } | null
  stack?: Array<{ name?: string | null; role?: string | null }> | null
  cover?: {
    url?: string | null
    width?: number | null
    height?: number | null
    alt?: string | null
  } | null
  updatedAt?: string
  meta?: {
    title?: string | null
    description?: string | null
    image?:
      | {
          url?: string | null
          width?: number | null
          height?: number | null
          alt?: string | null
        }
      | string
      | null
  } | null
}

function mapWorkDoc(d: RawWorkDoc): WorkEntry {
  return {
    id: String(d.id),
    slug: d.slug,
    title: d.title,
    category: d.category ?? "",
    ord: d.ord ?? "",
    tags: d.tags?.map((t) => t.tag ?? "") ?? [],
    description: d.description ?? "",
    briefing: {
      problem: d.briefing?.problem ?? "",
      approach: d.briefing?.approach?.map((a) => a.step ?? "") ?? [],
      impact: d.briefing?.impact ?? "",
      quote: d.briefing?.quote ?? "",
    },
    stack: (d.stack ?? []).map((s) => ({
      name: s.name ?? "",
      role: s.role ?? "",
    })),
    cover: typeof d.cover === "object" ? d.cover : null,
    meta: d.meta
      ? {
          title: d.meta.title,
          description: d.meta.description,
          image: typeof d.meta.image === "object" ? d.meta.image : null,
        }
      : d.meta,
  }
}

const _getCachedWorkEntries = unstable_cache(
  async (): Promise<WorkEntry[]> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "work",
      where: { status: { equals: "published" } },
      sort: "ord",
      limit: 50,
      depth: 1,
    })
    return (result.docs as unknown as RawWorkDoc[]).map(mapWorkDoc)
  },
  ["work-entries"],
  { tags: [CACHE_TAGS.work], revalidate: false },
)

export async function getCachedWorkEntries(): Promise<WorkEntry[]> {
  return _getCachedWorkEntries()
}

const _getSitemapWork = unstable_cache(
  async () => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "work",
      where: { status: { equals: "published" } },
      sort: "ord",
      limit: 0,
      pagination: false,
      select: { slug: true, updatedAt: true },
      depth: 0,
    })
    return (result.docs as unknown as RawWorkDoc[]).map((d) => ({
      slug: d.slug,
      updatedAt: d.updatedAt ?? "",
    }))
  },
  ["sitemap-work"],
  { tags: [CACHE_TAGS.work], revalidate: false },
)

export async function getSitemapWork(): Promise<{ slug: string; updatedAt: string }[]> {
  return _getSitemapWork()
}

// ─── Projects ─────────────────────────────────────────────────────────────────

interface RawProjectDoc {
  id: string
  title: string
  subtitle?: string | null
  description?: string | null
  category?: string | null
  featured?: boolean | null
  liveUrl?: string | null
  repoUrl?: string | null
  startDate?: string | null
  endDate?: string | null
  tags?: Array<{ tag?: string | null }> | null
  highlights?: Array<{ point?: string | null }> | null
  cover?: {
    url: string
    width?: number | null
    height?: number | null
    alt?: string | null
  } | null
}

const _getCachedProjects = unstable_cache(
  async (): Promise<ProjectEntry[]> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "projects",
      where: { status: { equals: "published" } },
      limit: 50,
      depth: 1,
      select: {
        id: true,
        title: true,
        subtitle: true,
        description: true,
        category: true,
        featured: true,
        liveUrl: true,
        repoUrl: true,
        startDate: true,
        endDate: true,
        tags: true,
        highlights: true,
        cover: true,
      },
    })
    return (result.docs as unknown as RawProjectDoc[]).map((d) => ({
      id: String(d.id),
      title: d.title,
      subtitle: d.subtitle ?? undefined,
      description: d.description ?? undefined,
      category: d.category ?? undefined,
      tags: d.tags?.map((t) => t.tag ?? "") ?? [],
      liveUrl: d.liveUrl ?? undefined,
      repoUrl: d.repoUrl ?? undefined,
      startDate: d.startDate ?? undefined,
      endDate: d.endDate ?? undefined,
      highlights: d.highlights?.map((h) => h.point ?? "") ?? [],
      featured: d.featured ?? false,
      cover: typeof d.cover === "object" && d.cover?.url ? d.cover : null,
    }))
  },
  ["projects"],
  { tags: [CACHE_TAGS.projects], revalidate: false },
)

export async function getCachedProjects(): Promise<ProjectEntry[]> {
  return _getCachedProjects()
}

// ─── Timeline ─────────────────────────────────────────────────────────────────

interface RawTimelineDoc {
  id: string
  company: string
  role: string
  start: string
  end?: string | null
  summary?: string | null
  tags?: Array<{ tag?: string | null }> | null
  order?: number | null
}

const _getCachedTimeline = unstable_cache(
  async (): Promise<TimelineEntry[]> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "timeline",
      sort: "order",
      limit: 20,
      depth: 0,
    })
    return (result.docs as unknown as RawTimelineDoc[]).map((d) => ({
      id: String(d.id),
      company: d.company,
      role: d.role,
      start: d.start,
      end: d.end ?? null,
      summary: d.summary ?? undefined,
      tags: d.tags?.map((t) => t.tag ?? "") ?? [],
      order: d.order ?? undefined,
    }))
  },
  ["timeline"],
  { tags: [CACHE_TAGS.timeline], revalidate: false },
)

export async function getCachedTimeline(): Promise<TimelineEntry[]> {
  return _getCachedTimeline()
}

// ─── Education ────────────────────────────────────────────────────────────────

interface RawEducationDoc {
  id: string
  institution: string
  degree: string
  location?: string | null
  start?: string | null
  end?: string | null
  gpa?: string | null
  status?: string | null
  order?: number | null
}

const _getCachedEducation = unstable_cache(
  async (): Promise<EducationEntry[]> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "education",
      sort: "order",
      limit: 20,
      depth: 0,
    })
    return (result.docs as unknown as RawEducationDoc[]).map((d) => ({
      id: String(d.id),
      institution: d.institution,
      degree: d.degree,
      location: d.location ?? undefined,
      start: d.start ?? undefined,
      end: d.end ?? undefined,
      gpa: d.gpa ?? undefined,
      status: (d.status as EducationEntry["status"]) ?? undefined,
      order: d.order ?? undefined,
    }))
  },
  ["education"],
  { tags: [CACHE_TAGS.education], revalidate: false },
)

export async function getCachedEducation(): Promise<EducationEntry[]> {
  return _getCachedEducation()
}

// ─── Certifications ───────────────────────────────────────────────────────────

interface RawCertificationDoc {
  id: string
  name: string
  issuer: string
  year: string
  credentialUrl?: string | null
  order?: number | null
}

const _getCachedCertifications = unstable_cache(
  async (): Promise<CertificationEntry[]> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "certifications",
      sort: "order",
      limit: 20,
      depth: 0,
    })
    return (result.docs as unknown as RawCertificationDoc[]).map((d) => ({
      id: String(d.id),
      name: d.name,
      issuer: d.issuer,
      year: d.year,
      credentialUrl: d.credentialUrl ?? undefined,
      order: d.order ?? undefined,
    }))
  },
  ["certifications"],
  { tags: [CACHE_TAGS.certifications], revalidate: false },
)

export async function getCachedCertifications(): Promise<CertificationEntry[]> {
  return _getCachedCertifications()
}

// ─── Pages ────────────────────────────────────────────────────────────────────

export interface RawPageDoc {
  id?: string
  title?: string
  slug: string
  template: string
  lastUpdated?: string | null
  updatedAt: string
  body?: unknown
  meta?: {
    title?: string | null
    description?: string | null
    image?: { url?: string | null } | string | null
  } | null
}

const _getSitemapPages = unstable_cache(
  async () => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "pages",
      limit: 0,
      pagination: false,
      select: { slug: true, template: true, lastUpdated: true, updatedAt: true },
      depth: 0,
    })
    return (result.docs as unknown as RawPageDoc[]).map((d) => ({
      slug: d.slug,
      template: d.template as "legal" | "basic",
      lastUpdated: d.lastUpdated ?? null,
      updatedAt: d.updatedAt,
    }))
  },
  ["sitemap-pages"],
  { tags: [CACHE_TAGS.pages], revalidate: false },
)

export async function getSitemapPages(): Promise<
  {
    slug: string
    template: "legal" | "basic"
    lastUpdated: string | null
    updatedAt: string
  }[]
> {
  return _getSitemapPages()
}

const _getCachedBasicPage = unstable_cache(
  async (slug: string): Promise<RawPageDoc | null> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "pages",
      where: {
        and: [{ slug: { equals: slug } }, { template: { equals: "basic" } }],
      } as Where,
      limit: 1,
      depth: 1,
    })
    return (result.docs[0] as unknown as RawPageDoc) ?? null
  },
  ["basic-page"],
  { tags: [CACHE_TAGS.pages], revalidate: false },
)

export const getCachedBasicPage = (slug: string) => _getCachedBasicPage(slug)

const _getCachedLegalPage = unstable_cache(
  async (slug: string): Promise<RawPageDoc | null> => {
    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: "pages",
      where: {
        and: [{ slug: { equals: slug } }, { template: { equals: "legal" } }],
      } as Where,
      limit: 1,
      depth: 1,
    })
    return (result.docs[0] as unknown as RawPageDoc) ?? null
  },
  ["legal-page"],
  { tags: [CACHE_TAGS.pages], revalidate: false },
)

export const getCachedLegalPage = (slug: string) => _getCachedLegalPage(slug)

// ─── Site Settings ────────────────────────────────────────────────────────────

export interface RawSiteSettings {
  maintenanceMode?: { enabled?: boolean | null; message?: string | null } | null
  availability?: { available?: boolean | null; label?: string | null } | null
  headline?: string | null
  subheadline?: string | null
  eyebrow?: string | null
  stats?: Array<{ value: string; label: string }> | null
  identity?: {
    name?: string | null
    handle?: string | null
    role?: string | null
    location?: string | null
    timezone?: string | null
    email?: string | null
    siteUrl?: string | null
    description?: string | null
    alternateName?: string | null
    addressCity?: string | null
    addressRegion?: string | null
    addressCountry?: string | null
  } | null
  socials?: Array<{
    platform: string
    url: string
    label?: string | null
  }> | null
  philosophy?: Array<{ title: string; body: string }> | null
  resume?: { url?: string | null; filename?: string | null } | null
}

const _getCachedSiteSettings = unstable_cache(
  async (): Promise<RawSiteSettings | null> => {
    const payload = await getPayloadClient()
    const result = await payload.findGlobal({ slug: "site-settings", depth: 1 })
    return result as unknown as RawSiteSettings
  },
  ["site-settings"],
  { tags: [CACHE_TAGS.siteSettings], revalidate: false },
)

export async function getCachedSiteSettings(): Promise<RawSiteSettings | null> {
  try {
    return await _getCachedSiteSettings()
  } catch {
    return null
  }
}

// ─── Draft/Preview Fetchers ───────────────────────────────────────────────────

export async function getPreviewPost(slug: string): Promise<RawPostDoc | null> {
  const payload = await getPayloadClient()
  const result = await payload.find({
    collection: "posts",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  return (result.docs[0] as unknown as RawPostDoc) ?? null
}

export async function getPreviewPage(slug: string, template?: string): Promise<RawPageDoc | null> {
  const payload = await getPayloadClient()
  const where: Where = { slug: { equals: slug } }
  if (template) where.template = { equals: template }
  const result = await payload.find({
    collection: "pages",
    where,
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  return (result.docs[0] as unknown as RawPageDoc) ?? null
}
