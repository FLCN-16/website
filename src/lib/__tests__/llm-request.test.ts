import { describe, expect, it } from "vitest"

import { getLlmPostSlug, isLlmUserAgent, prefersMarkdownAccept } from "@/lib/llm-request"

function makeRequest({
  pathname,
  method = "GET",
  headers = {},
  search = "",
}: {
  pathname: string
  method?: string
  headers?: Record<string, string>
  search?: string
}) {
  const url = new URL(`https://www.thefalcon.dev${pathname}${search}`)
  return {
    method,
    headers: new Headers(headers),
    nextUrl: url,
  }
}

describe("prefersMarkdownAccept", () => {
  it("returns true when text/markdown is explicitly preferred", () => {
    expect(prefersMarkdownAccept("text/markdown")).toBe(true)
    expect(prefersMarkdownAccept("text/x-markdown")).toBe(true)
    expect(prefersMarkdownAccept("text/markdown, text/html;q=0.9, */*;q=0.8")).toBe(true)
    expect(prefersMarkdownAccept("text/html;q=0.8, text/markdown;q=1.0")).toBe(true)
  })

  it("returns false for browsers, wildcards, or when HTML has higher quality", () => {
    expect(prefersMarkdownAccept(null)).toBe(false)
    expect(prefersMarkdownAccept("")).toBe(false)
    expect(prefersMarkdownAccept("*/*")).toBe(false)
    expect(prefersMarkdownAccept("text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")).toBe(false)
    expect(prefersMarkdownAccept("text/html, text/markdown;q=0.5")).toBe(false)
    expect(prefersMarkdownAccept("text/markdown;q=0")).toBe(false)
  })
})

describe("isLlmUserAgent", () => {
  it("matches known LLM crawlers and AI fetch agents", () => {
    for (const ua of [
      "GPTBot/1.0 (+https://openai.com/gptbot)",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
      "OAI-SearchBot/1.0",
      "ClaudeBot/1.0 (+claudebot@anthropic.com)",
      "Claude-User/1.0",
      "Claude-Web/1.0",
      "anthropic-ai",
      "PerplexityBot/1.0",
      "Perplexity-User/1.0",
      "Mozilla/5.0 (compatible; Google-Extended)",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GoogleOther) Chrome/135.0.0.0 Safari/537.36",
      "Google-CloudVertexBot",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko; compatible; Google-Agent) Chrome/135.0.0.0 Safari/537.36",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36 (compatible; Google-GeminiNotebook)",
      "Google-NotebookLM",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Gemini-Deep-Research; +https://gemini.google/overview/deep-research/) Chrome/135.0.0.0 Safari/537.36",
      "Applebot-Extended/0.1",
      "meta-externalagent/1.1",
      "CCBot/2.0",
      "MistralAI-User/1.0",
      "Cohere-AI",
    ]) {
      expect(isLlmUserAgent(ua)).toBe(true)
    }
  })

  it("does not match browsers, search indexers, or social link preview bots", () => {
    for (const ua of [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "GoogleOther-Image/1.0",
      "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1)",
      "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
      "Twitterbot/1.0",
      "facebookexternalhit/1.1",
      "LinkedInBot/1.0",
      "WhatsApp/2.23.20.0",
      "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
      "Mozilla/5.0 Chrome-Lighthouse",
    ]) {
      expect(isLlmUserAgent(ua)).toBe(false)
    }
  })
})

describe("getLlmPostSlug", () => {
  it("extracts slug for LLM Accept header or AI User-Agent on /writing/<slug>", () => {
    expect(
      getLlmPostSlug(
        makeRequest({
          pathname: "/writing/why-companies-are-moving-to-post-quantum-encryption",
          headers: { accept: "text/markdown" },
        }),
      ),
    ).toBe("why-companies-are-moving-to-post-quantum-encryption")

    expect(
      getLlmPostSlug(
        makeRequest({
          pathname: "/writing/why-companies-are-moving-to-post-quantum-encryption",
          method: "HEAD",
          headers: { accept: "*/*", "user-agent": "Claude-User/1.0" },
        }),
      ),
    ).toBe("why-companies-are-moving-to-post-quantum-encryption")
  })

  it("returns null for browsers, RSC navigations, non-GET/HEAD, and non-post paths", () => {
    expect(
      getLlmPostSlug(
        makeRequest({
          pathname: "/writing/why-companies-are-moving-to-post-quantum-encryption",
          headers: {
            accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "user-agent": "Mozilla/5.0 Chrome/126.0.0.0 Safari/537.36",
          },
        }),
      ),
    ).toBeNull()

    expect(
      getLlmPostSlug(
        makeRequest({
          pathname: "/writing/why-companies-are-moving-to-post-quantum-encryption",
          headers: { accept: "text/markdown", rsc: "1" },
        }),
      ),
    ).toBeNull()

    expect(
      getLlmPostSlug(
        makeRequest({
          pathname: "/writing/why-companies-are-moving-to-post-quantum-encryption",
          headers: { accept: "text/markdown" },
          search: "?_rsc=abc123",
        }),
      ),
    ).toBeNull()

    expect(
      getLlmPostSlug(
        makeRequest({
          pathname: "/writing/why-companies-are-moving-to-post-quantum-encryption",
          method: "POST",
          headers: { accept: "text/markdown" },
        }),
      ),
    ).toBeNull()

    expect(
      getLlmPostSlug(
        makeRequest({
          pathname: "/writing",
          headers: { accept: "text/markdown", "user-agent": "ClaudeBot/1.0" },
        }),
      ),
    ).toBeNull()

    expect(
      getLlmPostSlug(
        makeRequest({
          pathname: "/work/study-iq",
          headers: { accept: "text/markdown", "user-agent": "GPTBot/1.0" },
        }),
      ),
    ).toBeNull()
  })
})
