// @vitest-environment jsdom
import type { ReactNode } from "react"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import * as writingPage from "@/app/(site)/writing/page"
import * as tagPage from "@/app/(site)/writing/tag/[tag]/page"
import type { Post } from "@/lib/types"
import { defaultFilters, filterArchivePosts } from "@/lib/writing-archive"

import { WritingList } from "../writing-list"

const mockReplace = vi.fn()
const mockPush = vi.fn()
let mockSearchParams = new URLSearchParams()

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  useSearchParams: () => mockSearchParams,
}))

vi.mock("swiper/react", () => ({
  Swiper: ({ children }: { children?: ReactNode }) => <div data-testid="swiper">{children}</div>,
  SwiperSlide: ({ children }: { children?: ReactNode }) => <div data-testid="swiper-slide">{children}</div>,
}))

vi.mock("swiper/modules", () => ({
  A11y: {},
  Autoplay: {},
  Keyboard: {},
}))

vi.mock("@/lib/analytics", () => ({
  trackEvent: vi.fn(),
}))

const mockGetCachedPosts = vi.fn<() => Promise<Post[]>>()
const mockGetCachedSiteSettings = vi.fn()

vi.mock("@/lib/data", () => ({
  getCachedPosts: () => mockGetCachedPosts(),
  getCachedSiteSettings: () => mockGetCachedSiteSettings(),
}))

function makePost(overrides: Partial<Post> & Pick<Post, "id" | "title" | "slug">): Post {
  return {
    excerpt: "Article summary",
    cover: null,
    tags: ["Architecture"],
    publishedAt: "2026-03-01T00:00:00.000Z",
    readingTime: 6,
    featured: false,
    ...overrides,
  }
}

const samplePosts: Post[] = [
  makePost({
    id: "p-feat",
    title: "Featured Architecture Essay",
    slug: "featured-architecture-essay",
    featured: true,
    publishedAt: "2026-06-01T00:00:00.000Z",
    tags: ["Architecture"],
    readingTime: 18,
  }),
  ...Array.from({ length: 14 }, (_, i) =>
    makePost({
      id: `p-${i + 1}`,
      title: i === 0 ? "Next.js Caching Patterns" : `Engineering Note ${i + 1}`,
      slug: `engineering-note-${i + 1}`,
      publishedAt: `2026-05-${String(28 - i).padStart(2, "0")}T00:00:00.000Z`,
      tags: i % 2 === 0 ? ["Next.js"] : ["React"],
      readingTime: i === 0 ? 4 : 8,
    }),
  ),
]

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe("/writing ISR page and WritingList", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchParams = new URLSearchParams()
    window.history.replaceState(null, "", "/writing")
    Object.defineProperty(window, "scrollTo", { writable: true, value: vi.fn() })
  })

  afterEach(() => {
    cleanup()
  })

  it("configures /writing with ISR revalidate=false and static metadata", async () => {
    expect(writingPage.revalidate).toBe(false)
    mockGetCachedSiteSettings.mockResolvedValueOnce(null)

    const metadata = await writingPage.generateMetadata()
    expect(metadata.title).toBe("Writing")
  })

  it("server-renders featured post, page 1 rows, filters, and pagination into static HTML", async () => {
    mockGetCachedPosts.mockResolvedValueOnce(samplePosts)
    mockGetCachedSiteSettings.mockResolvedValueOnce(null)

    const element = await writingPage.default()
    const html = renderToStaticMarkup(<QueryClientProvider client={new QueryClient()}>{element}</QueryClientProvider>)

    expect(html).toContain("Featured Architecture Essay")
    expect(html).toContain("Next.js Caching Patterns")
    expect(html).toContain("Page 1 of 2")
    expect(html).toContain('href="/writing?page=2"')
    // Page 2 items are not in the initial page 1 grid HTML
    expect(html).not.toContain("Engineering Note 14")
  })

  it("filters and paginates instantly while syncing clean tag paths", () => {
    const initial = filterArchivePosts(samplePosts, 1, defaultFilters)

    renderWithQuery(
      <WritingList
        allPosts={samplePosts}
        initialFeatured={initial.featured}
        initialRows={initial.rows}
        initialTotalPages={initial.totalPages}
        allTags={initial.allTags}
      />,
    )

    expect(screen.getByText("Featured Architecture Essay")).toBeTruthy()
    expect(screen.getByText("Page 1 of 2")).toBeTruthy()

    // Click Next page
    fireEvent.click(screen.getByRole("link", { name: /Next page/ }))
    expect(screen.getByText("Page 2 of 2")).toBeTruthy()
    expect(screen.getByText("Engineering Note 14")).toBeTruthy()
    expect(window.location.search).toBe("?page=2")

    // Filter by tag resets to page 1 and filters rows immediately
    fireEvent.click(screen.getByRole("button", { name: "Architecture" }))
    expect(screen.getByText("Featured Architecture Essay")).toBeTruthy()
    expect(screen.queryByText("Next.js Caching Patterns")).toBeNull()
    expect(mockReplace).toHaveBeenCalledWith("/writing/tag/Architecture", { scroll: false })
  })

  it.each(["AI Infrastructure", "C++", "Google I/O", "100% coverage", "literal%20tag"])(
    "serves a one-article archive and its canonical for %s",
    async (tag) => {
      const post = makePost({ id: "only", title: "Matching article", slug: "matching", tags: [tag] })
      mockGetCachedPosts.mockResolvedValue([post, samplePosts[0]])
      mockGetCachedSiteSettings.mockResolvedValue(null)
      const segment = encodeURIComponent(tag)
      const props = { params: Promise.resolve({ tag: segment }) }
      const metadata = await tagPage.generateMetadata(props)
      expect(new URL(String(metadata.alternates?.canonical)).pathname).toBe(`/writing/tag/${segment}`)
      expect(metadata.robots).toMatchObject({ index: true })
      const element = await tagPage.default(props)
      const html = renderToStaticMarkup(<QueryClientProvider client={new QueryClient()}>{element}</QueryClientProvider>)
      expect(html).toContain("Matching article")
      expect(html).not.toContain("Featured Architecture Essay")
    },
  )

  it("clears an initially rendered tag before the destination page loads", () => {
    window.history.replaceState(null, "", "/writing/tag/Architecture")
    const filters = { ...defaultFilters, tags: ["Architecture"] }
    const initial = filterArchivePosts(samplePosts, 1, filters)
    renderWithQuery(
      <WritingList
        allPosts={samplePosts}
        initialFeatured={initial.featured}
        initialRows={initial.rows}
        initialTotalPages={initial.totalPages}
        allTags={initial.allTags}
        initialFilters={filters}
      />,
    )
    expect(screen.queryByText("Next.js Caching Patterns")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /Clear/ }))
    expect(screen.getByText("Next.js Caching Patterns")).toBeTruthy()
    expect(mockReplace).toHaveBeenCalledWith("/writing", { scroll: false })
  })

  it("applies URL searchParams (such as ?tag=... or ?page=2) on initial load", () => {
    mockSearchParams = new URLSearchParams("tag=Architecture")
    const initial = filterArchivePosts(samplePosts, 1, defaultFilters)

    renderWithQuery(
      <WritingList
        allPosts={samplePosts}
        initialFeatured={initial.featured}
        initialRows={initial.rows}
        initialTotalPages={initial.totalPages}
        allTags={initial.allTags}
      />,
    )

    expect(screen.getByText("Featured Architecture Essay")).toBeTruthy()
    expect(screen.queryByText("Next.js Caching Patterns")).toBeNull()
  })

  it("resets local client pagination override when searchParams change (e.g. back navigation)", () => {
    const initial = filterArchivePosts(samplePosts, 1, defaultFilters)
    const { rerender } = renderWithQuery(
      <WritingList
        allPosts={samplePosts}
        initialFeatured={initial.featured}
        initialRows={initial.rows}
        initialTotalPages={initial.totalPages}
        allTags={initial.allTags}
      />,
    )

    fireEvent.click(screen.getByRole("link", { name: /Next page/ }))
    expect(screen.getByText("Page 2 of 2")).toBeTruthy()

    mockSearchParams = new URLSearchParams("tag=Architecture")
    rerender(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <WritingList
          allPosts={samplePosts}
          initialFeatured={initial.featured}
          initialRows={initial.rows}
          initialTotalPages={initial.totalPages}
          allTags={initial.allTags}
        />
      </QueryClientProvider>,
    )

    expect(screen.getByText("Featured Architecture Essay")).toBeTruthy()
    expect(screen.queryByText("Next.js Caching Patterns")).toBeNull()
  })
})
