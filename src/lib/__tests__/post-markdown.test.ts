import { NodeFormat } from "@payloadcms/richtext-lexical"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { RawPostDoc } from "@/lib/data"
import { buildPostMarkdown, lexicalToMarkdown } from "@/lib/post-markdown"
import { buildIdentity } from "@/lib/site-identity"

const mockGetCachedPost = vi.fn()
const mockGetCachedSiteSettings = vi.fn()
const mockPayloadFind = vi.fn()

vi.mock("@/lib/data", () => ({
  getCachedPost: (slug: string) => mockGetCachedPost(slug),
  getCachedSiteSettings: () => mockGetCachedSiteSettings(),
}))

vi.mock("@/lib/payload", () => ({
  getPayloadClient: async () => ({
    find: (...args: unknown[]) => mockPayloadFind(...args),
  }),
}))

const TEST_IDENTITY = buildIdentity({
  identity: {
    name: "Rishabh Kumar",
    handle: "thefalcon",
    siteUrl: "https://www.thefalcon.dev/",
  },
})

function textNode(text: string, format = 0) {
  return { type: "text", text, format, version: 1 }
}

describe("lexicalToMarkdown", () => {
  it("returns empty string for missing or empty body", () => {
    expect(lexicalToMarkdown(null)).toBe("")
    expect(lexicalToMarkdown(undefined)).toBe("")
    expect(lexicalToMarkdown({ root: { children: [] } })).toBe("")
  })

  it("serializes headings, inline formatting, and backtick escaping cleanly", () => {
    const body = {
      root: {
        children: [
          { type: "heading", tag: "h2", children: [textNode("Post-Quantum "), textNode("Overview", NodeFormat.IS_CODE)] },
          {
            type: "paragraph",
            children: [
              textNode("Normal"),
              textNode(" bold ", NodeFormat.IS_BOLD),
              textNode("italic", NodeFormat.IS_ITALIC),
              textNode(" "),
              textNode("both", NodeFormat.IS_BOLD | NodeFormat.IS_ITALIC),
              textNode(" "),
              textNode("old", NodeFormat.IS_STRIKETHROUGH),
              textNode(" "),
              textNode("x`y", NodeFormat.IS_CODE),
              textNode(" 2"),
              textNode("256", NodeFormat.IS_SUPERSCRIPT),
              textNode(" H"),
              textNode("2", NodeFormat.IS_SUBSCRIPT),
              textNode("O"),
            ],
          },
        ],
      },
    }

    expect(lexicalToMarkdown(body)).toBe(
      "## Post-Quantum `Overview`\n\nNormal **bold** *italic* ***both*** ~~old~~ ``x`y`` 2<sup>256</sup> H<sub>2</sub>O",
    )
  })

  it("serializes internal links, external links, autolinks, and uploads", () => {
    const body = {
      root: {
        children: [
          {
            type: "paragraph",
            children: [
              {
                type: "link",
                fields: { linkType: "internal", doc: { relationTo: "posts", value: { slug: "other-post" } } },
                children: [textNode("other post")],
              },
              textNode(" and "),
              {
                type: "link",
                fields: { linkType: "custom", url: "https://nist.gov" },
                children: [textNode("NIST")],
              },
              textNode(" and "),
              {
                type: "autolink",
                fields: { url: "https://www.thefalcon.dev" },
                children: [textNode("https://www.thefalcon.dev")],
              },
            ],
          },
          {
            type: "upload",
            fields: { alt: "Lattice diagram" },
            value: { url: "/media/lattice.png", filename: "lattice.png", mimeType: "image/png" },
          },
          {
            type: "upload",
            value: { url: "https://media.thefalcon.dev/spec.pdf", filename: "spec.pdf", mimeType: "application/pdf" },
          },
        ],
      },
    }

    expect(lexicalToMarkdown(body, { baseUrl: "https://www.thefalcon.dev/" })).toBe(
      [
        "[other post](https://www.thefalcon.dev/writing/other-post) and [NIST](https://nist.gov) and [https://www.thefalcon.dev](https://www.thefalcon.dev)",
        "![Lattice diagram](https://www.thefalcon.dev/media/lattice.png)",
        "[spec.pdf](https://media.thefalcon.dev/spec.pdf)",
      ].join("\n\n"),
    )
  })

  it("serializes nested lists, ordered lists, checklists, quotes, rules, code blocks, and tables", () => {
    const body = {
      root: {
        children: [
          {
            type: "list",
            tag: "ul",
            listType: "bullet",
            children: [
              { type: "listitem", children: [textNode("First")] },
              {
                type: "listitem",
                children: [
                  {
                    type: "list",
                    tag: "ol",
                    listType: "number",
                    start: 3,
                    children: [{ type: "listitem", children: [textNode("Nested three")] }],
                  },
                ],
              },
            ],
          },
          {
            type: "list",
            tag: "ul",
            listType: "check",
            children: [
              { type: "listitem", checked: true, children: [textNode("Done")] },
              { type: "listitem", checked: false, children: [textNode("Todo")] },
            ],
          },
          {
            type: "quote",
            children: [textNode("Line one"), { type: "linebreak" }, textNode("Line two")],
          },
          { type: "horizontalrule" },
          {
            type: "code",
            language: "ts",
            children: [textNode("const md = '```'"), { type: "linebreak" }, textNode("console.log(md)")],
          },
          {
            type: "table",
            children: [
              {
                type: "tablerow",
                children: [
                  { type: "tablecell", children: [{ type: "paragraph", children: [textNode("Alg")] }] },
                  { type: "tablecell", children: [{ type: "paragraph", children: [textNode("Use")] }] },
                ],
              },
              {
                type: "tablerow",
                children: [
                  { type: "tablecell", children: [{ type: "paragraph", children: [textNode("ML-KEM")] }] },
                  { type: "tablecell", children: [{ type: "paragraph", children: [textNode("Key exchange")] }] },
                ],
              },
            ],
          },
        ],
      },
    }

    expect(lexicalToMarkdown(body)).toBe(
      [
        "- First\n    3. Nested three",
        "- [x] Done\n- [ ] Todo",
        "> Line one  \n> Line two",
        "---",
        "````ts\nconst md = '```'\nconsole.log(md)\n````",
        "| Alg | Use |\n| --- | --- |\n| ML-KEM | Key exchange |",
      ].join("\n\n"),
    )
  })
})

describe("buildPostMarkdown", () => {
  it("renders frontmatter, heading, excerpt, metadata line, and body with trailing slash stripped", () => {
    const post: RawPostDoc = {
      id: "1",
      title: 'Why Companies: "Move" to Post-Quantum',
      slug: "why-companies-are-moving-to-post-quantum-encryption",
      excerpt: "Harvest now, decrypt later is driving migration.",
      publishedAt: "2026-06-15T10:30:00.000Z",
      updatedAt: "2026-06-16T08:00:00.000Z",
      readingTime: 6,
      tags: ["Security", "Cryptography"],
      cover: { url: "/media/pqc.png", width: 1200, height: 630, alt: "PQC" },
      body: {
        root: {
          children: [
            { type: "heading", tag: "h2", children: [textNode("Threat Model")] },
            { type: "paragraph", children: [textNode("Quantum computers threaten RSA and ECC.")] },
          ],
        },
      },
    }

    const md = buildPostMarkdown({ post, identity: TEST_IDENTITY })
    expect(md).toContain('title: "Why Companies: \\"Move\\" to Post-Quantum"')
    expect(md).toContain('url: "https://www.thefalcon.dev/writing/why-companies-are-moving-to-post-quantum-encryption"')
    expect(md).not.toContain("markdown_url:")
    expect(md).toContain('cover: "https://www.thefalcon.dev/media/pqc.png"')
    expect(md).toContain("reading_time_minutes: 6")
    expect(md).toContain('tags:\n  - "Security"\n  - "Cryptography"')
    expect(md).toContain('# Why Companies: "Move" to Post-Quantum')
    expect(md).toContain("> Harvest now, decrypt later is driving migration.")
    expect(md).toContain("Published: 2026-06-15 | Author: Rishabh Kumar | Reading time: 6 min | Tags: Security, Cryptography")
    expect(md).toContain("## Threat Model\n\nQuantum computers threaten RSA and ECC.\n")
  })
})

describe("GET /writing-md/[slug]", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("exports ISR revalidate=false, dynamicParams=true, and returns cached markdown with canonical link", async () => {
    mockGetCachedPost.mockResolvedValueOnce({
      id: "1",
      title: "Why Companies Are Moving to Post-Quantum Encryption",
      slug: "why-companies-are-moving-to-post-quantum-encryption",
      excerpt: "Quantum resilience overview.",
      publishedAt: "2026-06-15T00:00:00.000Z",
      updatedAt: "2026-06-15T00:00:00.000Z",
      readingTime: 5,
      tags: ["Security"],
      body: {
        root: {
          children: [{ type: "paragraph", children: [textNode("Body text.")] }],
        },
      },
    } satisfies RawPostDoc)
    mockGetCachedSiteSettings.mockResolvedValueOnce({
      identity: { name: "Rishabh Kumar", siteUrl: "https://www.thefalcon.dev" },
    })

    const route = await import("@/app/writing-md/[slug]/route")
    expect(route.revalidate).toBe(false)
    expect(route.dynamicParams).toBe(true)

    const response = await route.GET(
      new Request("https://www.thefalcon.dev/writing-md/why-companies-are-moving-to-post-quantum-encryption"),
      {
        params: Promise.resolve({ slug: "why-companies-are-moving-to-post-quantum-encryption" }),
      },
    )

    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("text/markdown; charset=utf-8")
    expect(response.headers.get("cache-control")).toBe("public, s-maxage=900, stale-while-revalidate=3600")
    expect(response.headers.get("vary")).toBe("Accept, User-Agent")
    expect(response.headers.get("link")).toBe(
      '<https://www.thefalcon.dev/writing/why-companies-are-moving-to-post-quantum-encryption>; rel="canonical"',
    )

    const text = await response.text()
    expect(text).toContain("# Why Companies Are Moving to Post-Quantum Encryption")
    expect(text).toContain("Body text.")
  })

  it("returns 404 when the post does not exist or is unpublished", async () => {
    mockGetCachedPost.mockResolvedValueOnce(null)
    mockGetCachedSiteSettings.mockResolvedValueOnce(null)

    const route = await import("@/app/writing-md/[slug]/route")
    const response = await route.GET(new Request("https://www.thefalcon.dev/writing-md/missing"), {
      params: Promise.resolve({ slug: "missing" }),
    })

    expect(response.status).toBe(404)
  })

  it("generates static params for published posts", async () => {
    mockPayloadFind.mockResolvedValueOnce({
      docs: [{ slug: "post-one" }, { slug: "post-two" }],
    })

    const route = await import("@/app/writing-md/[slug]/route")
    const params = await route.generateStaticParams()

    expect(params).toEqual([{ slug: "post-one" }, { slug: "post-two" }])
    expect(mockPayloadFind).toHaveBeenCalledWith({
      collection: "posts",
      where: { status: { equals: "published" } },
      limit: 1000,
      depth: 0,
    })
  })
})

describe("buildPostMarkdown FAQs", () => {
  const post = { id: "1", title: "T", slug: "t", updatedAt: "2026-01-01T00:00:00.000Z" }

  it("appends FAQs after the body", () => {
    const md = buildPostMarkdown({ post: { ...post, faqs: [{ question: "Why?", answer: "Because." }] }, identity: TEST_IDENTITY })
    expect(md.endsWith("## FAQ\n\n### Why?\n\nBecause.\n")).toBe(true)
  })

  it("omits the section when there are none", () => {
    expect(buildPostMarkdown({ post: { ...post, faqs: [] }, identity: TEST_IDENTITY })).not.toContain("## FAQ")
  })
})
