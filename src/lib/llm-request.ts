const LLM_USER_AGENT_PATTERNS = [
  /\bGPTBot\b/i,
  /\bOAI-SearchBot\b/i,
  /\bChatGPT-User\b/i,
  /\bClaudeBot\b/i,
  /\bClaude-Web\b/i,
  /\bClaude-User\b/i,
  /\bClaude-SearchBot\b/i,
  /\banthropic-ai\b/i,
  /\bPerplexityBot\b/i,
  /\bPerplexity-User\b/i,
  /\bGoogle-Extended\b/i,
  /\bGoogleOther\b(?!-)/i,
  /\bGoogle-CloudVertexBot\b/i,
  /\bGoogle-Agent\b/i,
  /\bGoogle-GeminiNotebook\b/i,
  /\bGoogle-NotebookLM\b/i,
  /\bGemini-Deep-Research\b/i,
  /\bApplebot-Extended\b/i,
  /\bCCBot\b/i,
  /\bmeta-externalagent\b/i,
  /\bMeta-ExternalFetcher\b/i,
  /\bCohere-AI\b/i,
  /\bcohere-training-data-crawler\b/i,
  /\bMistralAI-User\b/i,
  /\bDuckAssistBot\b/i,
  /\bYouBot\b/i,
  /\bBytespider\b/i,
  /\bAI2Bot\b/i,
  /\bFirecrawlAgent\b/i,
  /\bDeepSeek\b/i,
]

const WRITING_POST_PATH_RE = /^\/writing\/([^/]+)$/

interface MediaRange {
  type: string
  q: number
}

function parseAcceptHeader(accept: string): MediaRange[] {
  return accept
    .split(",")
    .map((part) => {
      const [rawType, ...params] = part.trim().split(";")
      const type = rawType.trim().toLowerCase()
      let q = 1
      for (const param of params) {
        const [k, v] = param.trim().split("=")
        if (k?.toLowerCase() === "q" && v !== undefined) {
          const parsed = Number.parseFloat(v)
          if (!Number.isNaN(parsed)) q = Math.max(0, Math.min(1, parsed))
        }
      }
      return { type, q }
    })
    .filter((item) => item.type.length > 0)
}

/**
 * Returns true when the HTTP `Accept` header explicitly asks for Markdown
 * (`text/markdown` or `text/x-markdown`) with quality >= any HTML media type.
 */
export function prefersMarkdownAccept(acceptHeader: string | null | undefined): boolean {
  if (!acceptHeader) return false
  const ranges = parseAcceptHeader(acceptHeader)

  let markdownQ = -1
  let htmlQ = -1

  for (const { type, q } of ranges) {
    if (type === "text/markdown" || type === "text/x-markdown") {
      markdownQ = Math.max(markdownQ, q)
    } else if (type === "text/html" || type === "application/xhtml+xml") {
      htmlQ = Math.max(htmlQ, q)
    }
  }

  return markdownQ > 0 && markdownQ >= htmlQ
}

/**
 * Returns true when the `User-Agent` belongs to a known LLM crawler or AI agent fetcher.
 * Excludes standard browsers, search indexers (Googlebot, Bingbot, Applebot), and social unfurlers.
 */
export function isLlmUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false
  return LLM_USER_AGENT_PATTERNS.some((pattern) => pattern.test(userAgent))
}

export interface LlmRequestLike {
  method: string
  headers: Pick<Headers, "get" | "has">
  nextUrl: Pick<URL, "pathname" | "searchParams">
}

/**
 * If the incoming request is an LLM/agent fetch for a `/writing/<slug>` post page,
 * returns the post slug; otherwise returns null so browsers receive HTML as usual.
 */
export function getLlmPostSlug(request: LlmRequestLike): string | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null

  const match = request.nextUrl.pathname.match(WRITING_POST_PATH_RE)
  if (!match) return null

  // Never hijack Next.js App Router RSC client-side navigations or prefetches.
  if (request.headers.has("rsc") || request.headers.has("next-router-state-tree") || request.nextUrl.searchParams.has("_rsc")) {
    return null
  }

  const accept = request.headers.get("accept")
  const userAgent = request.headers.get("user-agent")
  if (prefersMarkdownAccept(accept) || isLlmUserAgent(userAgent)) {
    return match[1]
  }

  return null
}
