import { describe, expect, it, vi } from "vitest"

import { buildLlmsTxt } from "@/lib/llms"
import { buildIdentity } from "@/lib/site-identity"

// Exact checks performed by Lighthouse's core/audits/agentic/llms-txt.js audit
const LIGHTHOUSE_H1_REGEX = /^[^\S\r\n]*#[^\S\r\n]+.+/m
const LIGHTHOUSE_LINK_REGEX = /\[[^[\]\r\n]+\]\([^)\r\n]+\)/

const mockGetCachedSiteSettings = vi.fn()
const mockGetCachedWorkEntries = vi.fn()
const mockGetCachedPosts = vi.fn()
const mockGetCachedProjects = vi.fn()

vi.mock("@/lib/data", () => ({
  getCachedSiteSettings: () => mockGetCachedSiteSettings(),
  getCachedWorkEntries: () => mockGetCachedWorkEntries(),
  getCachedPosts: () => mockGetCachedPosts(),
  getCachedProjects: () => mockGetCachedProjects(),
}))

describe("buildLlmsTxt", () => {
  it("satisfies Lighthouse llms-txt and llmstxt.org requirements with full CMS data", () => {
    const identity = buildIdentity({
      identity: {
        name: "Rishabh Kumar",
        handle: "thefalcon",
        role: "Technical Lead — Full Stack",
        location: "Jalandhar, Punjab, India",
        email: "me@thefalcon.dev",
        siteUrl: "https://www.thefalcon.dev/",
        description: "Full-Stack Technical Lead.\nShipping web and AI systems.",
      },
    })

    const output = buildLlmsTxt({
      identity,
      workEntries: [
        {
          id: "1",
          slug: "study-iq",
          title: "Study.IQ",
          category: "EdTech",
          ord: "01",
          tags: [],
          description: "Migrated checkout\nflows to Next.js.",
          briefing: { problem: "", approach: [], impact: "", quote: "" },
          stack: [],
        },
      ],
      posts: [
        {
          id: "2",
          slug: "mcp-spec",
          title: "MCP Spec",
          excerpt: "Stateless MCP\nlessons.",
        },
      ],
      projects: [
        {
          id: "3",
          title: "Kanban Tab",
          description: "New-tab Kanban board.",
          tags: [],
          liveUrl: "https://chromewebstore.google.com/detail/kanban-tab",
          highlights: [],
        },
        {
          id: "4",
          title: "Internal Tool",
          description: "Project without external URL.",
          tags: [],
          highlights: [],
        },
      ],
      disciplines: [
        {
          name: "Backend",
          tools: [
            { name: "Node.js", maturity: "expert" },
            { name: "Astro.js", maturity: "learning" },
          ],
        },
      ],
    })

    expect(output.length).toBeGreaterThanOrEqual(50)
    expect(LIGHTHOUSE_H1_REGEX.test(output)).toBe(true)
    expect(LIGHTHOUSE_LINK_REGEX.test(output)).toBe(true)

    const h1Lines = output.split("\n").filter((line) => /^#\s+/.test(line))
    expect(h1Lines).toEqual(["# Rishabh Kumar"])

    // Trailing slash stripped from base URL
    expect(output).toContain("- [About](https://www.thefalcon.dev/):")
    expect(output).toContain("- [Work](https://www.thefalcon.dev/work):")
    expect(output).not.toContain("https://www.thefalcon.dev//")

    // Multiline descriptions collapsed into single-line blockquote and list items
    expect(output).toContain(
      "> Technical Lead — Full Stack based in Jalandhar, Punjab, India. Full-Stack Technical Lead. Shipping web and AI systems.",
    )
    expect(output).toContain("- [Study.IQ](https://www.thefalcon.dev/work/study-iq): Migrated checkout flows to Next.js.")
    expect(output).toContain("- [MCP Spec](https://www.thefalcon.dev/writing/mcp-spec.md): Stateless MCP lessons.")

    // Every H2 section list item includes a Markdown link
    expect(output).toContain("- [Internal Tool](https://www.thefalcon.dev/projects): Project without external URL.")
    expect(output).toContain("- [Backend](https://www.thefalcon.dev/stack): Node.js")
    expect(output).not.toContain("Astro.js")
  })

  it("falls back to a valid H1 and omits empty sections when CMS data is blank", () => {
    const identity = buildIdentity({
      identity: {
        name: "   ",
        handle: "thefalcon",
        role: "",
        location: "",
        email: "",
        siteUrl: "https://www.thefalcon.dev",
        description: "",
      },
    })

    const output = buildLlmsTxt({
      identity,
      workEntries: [],
      posts: [],
      projects: [],
      disciplines: [],
    })

    expect(output.length).toBeGreaterThanOrEqual(50)
    expect(LIGHTHOUSE_H1_REGEX.test(output)).toBe(true)
    expect(LIGHTHOUSE_LINK_REGEX.test(output)).toBe(true)
    expect(output.startsWith("# thefalcon\n")).toBe(true)
    expect(output).not.toContain("## Selected Work")
    expect(output).not.toContain("## Writing")
    expect(output).not.toContain("## Projects")
    expect(output).not.toContain("## Stack Highlights")
  })
})

describe("GET /llms.txt", () => {
  it("exports static ISR revalidate=false and returns text/plain Markdown on CMS failure", async () => {
    mockGetCachedSiteSettings.mockRejectedValueOnce(new Error("DB down"))
    mockGetCachedWorkEntries.mockRejectedValueOnce(new Error("DB down"))
    mockGetCachedPosts.mockRejectedValueOnce(new Error("DB down"))
    mockGetCachedProjects.mockRejectedValueOnce(new Error("DB down"))

    const route = await import("@/app/llms.txt/route")
    expect(route.revalidate).toBe(false)

    const response = await route.GET()
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8")
    expect(response.headers.get("cache-control")).toBe("public, s-maxage=900, stale-while-revalidate=3600")

    const text = await response.text()
    expect(LIGHTHOUSE_H1_REGEX.test(text)).toBe(true)
    expect(LIGHTHOUSE_LINK_REGEX.test(text)).toBe(true)
    expect(text.length).toBeGreaterThanOrEqual(50)
  })
})
