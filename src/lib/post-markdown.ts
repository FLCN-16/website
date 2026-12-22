import { NodeFormat } from "@payloadcms/richtext-lexical"

import type { RawPostDoc } from "./data"
import { lexicalCodeText } from "./lexical-text"
import { normalizeTags, resolvePostCover } from "./posts"
import type { SiteIdentity } from "./site-identity"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LexicalNode = Record<string, any>

export interface LexicalToMarkdownOptions {
  baseUrl?: string
}

function toSingleLine(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim()
}

function resolveUrl(url: string, baseUrl?: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ""
  if (baseUrl && trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return `${baseUrl}${trimmed}`
  }
  return trimmed
}

function wrapInlineFormat(text: string, prefix: string, suffix: string): string {
  const match = text.match(/^(\s*)([\s\S]*?)(\s*)$/)
  if (!match) return text
  const [, leading, core, trailing] = match
  if (!core) return text
  return `${leading}${prefix}${core}${suffix}${trailing}`
}

function formatInlineCode(text: string): string {
  const runs = text.match(/`+/g)
  const maxRun = runs ? Math.max(...runs.map((r) => r.length)) : 0
  const fence = "`".repeat(maxRun + 1)
  const needsPadding = text.startsWith("`") || text.endsWith("`") || (text.startsWith(" ") && text.endsWith(" ") && text.trim().length > 0)
  return needsPadding ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`
}

function formatTextNode(node: LexicalNode): string {
  const raw = typeof node.text === "string" ? node.text : ""
  if (!raw) return ""
  const format = typeof node.format === "number" ? node.format : 0

  let out = raw
  if (format & NodeFormat.IS_CODE) {
    out = formatInlineCode(out)
  }
  if (format & NodeFormat.IS_BOLD && format & NodeFormat.IS_ITALIC) {
    out = wrapInlineFormat(out, "***", "***")
  } else {
    if (format & NodeFormat.IS_BOLD) out = wrapInlineFormat(out, "**", "**")
    if (format & NodeFormat.IS_ITALIC) out = wrapInlineFormat(out, "*", "*")
  }
  if (format & NodeFormat.IS_STRIKETHROUGH) {
    out = wrapInlineFormat(out, "~~", "~~")
  }
  if (format & NodeFormat.IS_SUBSCRIPT) {
    out = wrapInlineFormat(out, "<sub>", "</sub>")
  }
  if (format & NodeFormat.IS_SUPERSCRIPT) {
    out = wrapInlineFormat(out, "<sup>", "</sup>")
  }
  return out
}

export function resolveInternalHref(fields: LexicalNode | undefined, baseUrl?: string): string {
  const doc = fields?.doc
  const relationTo = typeof doc?.relationTo === "string" ? doc.relationTo : ""
  const value = doc?.value
  const slug = value && typeof value === "object" && typeof value.slug === "string" ? value.slug : ""

  if (slug) {
    let path = `/${slug}`
    if (relationTo === "posts") path = `/writing/${slug}`
    else if (relationTo === "work") path = `/work/${slug}`
    else if (relationTo === "pages") {
      path = value.template === "legal" ? `/legal/${slug}` : `/page/${slug}`
    }
    return resolveUrl(path, baseUrl)
  }

  return typeof fields?.url === "string" ? resolveUrl(fields.url, baseUrl) : ""
}

function serializeInline(nodes: unknown, baseUrl?: string): string {
  if (!Array.isArray(nodes)) return ""
  const parts: string[] = []

  for (const raw of nodes) {
    const node = raw as LexicalNode | null | undefined
    if (!node || typeof node !== "object") continue

    switch (node.type) {
      case "text":
        parts.push(formatTextNode(node))
        break
      case "linebreak":
        parts.push("  \n")
        break
      case "tab":
        parts.push("\t")
        break
      case "link": {
        const label = serializeInline(node.children, baseUrl)
        const href =
          node.fields?.linkType === "internal"
            ? resolveInternalHref(node.fields, baseUrl)
            : resolveUrl(String(node.fields?.url ?? ""), baseUrl)
        if (!href) parts.push(label)
        else parts.push(`[${label || href}](${href})`)
        break
      }
      case "autolink": {
        const href = resolveUrl(String(node.fields?.url ?? ""), baseUrl)
        const label = serializeInline(node.children, baseUrl)
        if (!href) parts.push(label)
        else parts.push(`[${label || href}](${href})`)
        break
      }
      case "relationship": {
        const value = node.value
        if (value && typeof value === "object" && typeof value.slug === "string") {
          const title = typeof value.title === "string" ? value.title : value.slug
          const path =
            node.relationTo === "posts" ? `/writing/${value.slug}` : node.relationTo === "work" ? `/work/${value.slug}` : `/${value.slug}`
          parts.push(`[${title}](${resolveUrl(path, baseUrl)})`)
        }
        break
      }
      default:
        if (Array.isArray(node.children)) {
          parts.push(serializeInline(node.children, baseUrl))
        } else if (typeof node.text === "string") {
          parts.push(node.text)
        }
        break
    }
  }

  return parts.join("")
}

function serializeCodeBlock(node: LexicalNode): string {
  const code = lexicalCodeText(node).replace(/\n+$/, "")
  const lang = typeof node.language === "string" ? node.language.trim() : ""
  const backtickRuns = code.match(/`+/g)
  const maxRun = backtickRuns ? Math.max(...backtickRuns.map((r) => r.length)) : 0
  const fence = "`".repeat(Math.max(3, maxRun + 1))
  return `${fence}${lang}\n${code}\n${fence}`
}

function serializeUpload(node: LexicalNode, baseUrl?: string): string | null {
  if (!node.value || typeof node.value !== "object") return null
  const doc = node.value as {
    url?: unknown
    filename?: unknown
    mimeType?: unknown
    alt?: unknown
  }
  const rawUrl = typeof doc.url === "string" ? doc.url : ""
  const url = resolveUrl(rawUrl, baseUrl)
  if (!url) return null

  const mimeType = typeof doc.mimeType === "string" ? doc.mimeType : ""
  const filename = typeof doc.filename === "string" ? doc.filename : url
  const altSource = (typeof node.fields?.alt === "string" && node.fields.alt) || (typeof doc.alt === "string" && doc.alt) || ""
  const alt = toSingleLine(altSource).replace(/\]/g, "\\]")

  if (mimeType && !mimeType.startsWith("image")) {
    return `[${toSingleLine(filename) || url}](${url})`
  }
  return `![${alt}](${url})`
}

function serializeList(node: LexicalNode, baseUrl: string | undefined, depth: number): string {
  const children = Array.isArray(node.children) ? (node.children as LexicalNode[]) : []
  const listType = node.listType === "number" || node.tag === "ol" ? "number" : node.listType === "check" ? "check" : "bullet"
  const start = typeof node.start === "number" && Number.isFinite(node.start) ? node.start : 1
  const lines: string[] = []
  let index = 0

  for (const item of children) {
    if (!item || item.type !== "listitem") continue
    const itemChildren = Array.isArray(item.children) ? (item.children as LexicalNode[]) : []

    // Lexical wraps nested lists inside a listitem containing only a list node.
    if (itemChildren.length === 1 && itemChildren[0]?.type === "list") {
      const nested = serializeList(itemChildren[0], baseUrl, depth + 1)
      if (nested) lines.push(nested)
      continue
    }

    const inlineNodes: LexicalNode[] = []
    const nestedLists: LexicalNode[] = []
    for (const child of itemChildren) {
      if (child?.type === "list") nestedLists.push(child)
      else inlineNodes.push(child)
    }

    const indent = "    ".repeat(depth)
    const prefix = listType === "number" ? `${start + index}. ` : listType === "check" ? `- [${item.checked ? "x" : " "}] ` : "- "
    const inlineText = serializeInline(inlineNodes, baseUrl).trim()
    lines.push(`${indent}${prefix}${inlineText}`)
    index++

    for (const nestedList of nestedLists) {
      const nested = serializeList(nestedList, baseUrl, depth + 1)
      if (nested) lines.push(nested)
    }
  }

  return lines.join("\n")
}

function serializeQuote(node: LexicalNode, baseUrl?: string): string | null {
  const children = Array.isArray(node.children) ? (node.children as LexicalNode[]) : []
  if (children.length === 0) return null

  const hasBlockChildren = children.some(
    (c) => c?.type === "paragraph" || c?.type === "heading" || c?.type === "list" || c?.type === "quote",
  )
  const raw = hasBlockChildren
    ? children
        .map((c) => serializeBlock(c, baseUrl))
        .filter((s): s is string => Boolean(s))
        .join("\n\n")
    : serializeInline(children, baseUrl).trim()

  if (!raw) return null
  return raw
    .split("\n")
    .map((line) => (line.trim() ? `> ${line}` : ">"))
    .join("\n")
}

function serializeTable(node: LexicalNode, baseUrl?: string): string | null {
  const rows = Array.isArray(node.children) ? (node.children as LexicalNode[]).filter((r) => r?.type === "tablerow") : []
  if (rows.length === 0) return null

  const matrix = rows.map((row) => {
    const cells = Array.isArray(row.children) ? (row.children as LexicalNode[]).filter((c) => c?.type === "tablecell") : []
    return cells.map((cell) => {
      const cellNodes = Array.isArray(cell.children) ? (cell.children as LexicalNode[]) : []
      const text = cellNodes
        .map((c) => (c?.type === "paragraph" ? serializeInline(c.children, baseUrl) : (serializeBlock(c, baseUrl) ?? "")))
        .join(" ")
      return toSingleLine(text).replace(/\|/g, "\\|")
    })
  })

  const colCount = Math.max(...matrix.map((r) => r.length), 0)
  if (colCount === 0) return null

  const normalizeRow = (r: string[]) => Array.from({ length: colCount }, (_, i) => r[i] ?? "")
  const header = normalizeRow(matrix[0])
  const separator = Array.from({ length: colCount }, () => "---")
  const bodyRows = matrix.slice(1).map(normalizeRow)

  return [header, separator, ...bodyRows].map((r) => `| ${r.join(" | ")} |`).join("\n")
}

function serializeBlock(node: LexicalNode | null | undefined, baseUrl?: string): string | null {
  if (!node || typeof node !== "object") return null

  switch (node.type) {
    case "heading": {
      const match = typeof node.tag === "string" ? node.tag.match(/^h([1-6])$/) : null
      const level = match ? Number(match[1]) : 2
      const text = toSingleLine(serializeInline(node.children, baseUrl))
      return text ? `${"#".repeat(level)} ${text}` : null
    }
    case "paragraph": {
      const text = serializeInline(node.children, baseUrl).trim()
      return text || null
    }
    case "list": {
      const out = serializeList(node, baseUrl, 0)
      return out || null
    }
    case "quote":
      return serializeQuote(node, baseUrl)
    case "code":
      return serializeCodeBlock(node)
    case "horizontalrule":
      return "---"
    case "upload":
      return serializeUpload(node, baseUrl)
    case "table":
      return serializeTable(node, baseUrl)
    case "relationship": {
      const text = serializeInline([node], baseUrl).trim()
      return text || null
    }
    default: {
      if (Array.isArray(node.children)) {
        const blocks = (node.children as LexicalNode[]).map((c) => serializeBlock(c, baseUrl)).filter((s): s is string => Boolean(s))
        return blocks.length > 0 ? blocks.join("\n\n") : null
      }
      if (typeof node.text === "string") {
        const text = node.text.trim()
        return text || null
      }
      return null
    }
  }
}

/**
 * Converts a Payload Lexical editor JSON tree into clean CommonMark/GFM Markdown.
 */
export function lexicalToMarkdown(body: unknown, options?: LexicalToMarkdownOptions): string {
  const root = (body as LexicalNode | null | undefined)?.root
  const children = Array.isArray(root?.children) ? (root.children as LexicalNode[]) : []
  if (children.length === 0) return ""

  const baseUrl = options?.baseUrl?.replace(/\/+$/, "")
  const blocks = children.map((node) => serializeBlock(node, baseUrl)).filter((s): s is string => Boolean(s))
  return blocks.join("\n\n")
}

function formatIsoDate(iso?: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString().slice(0, 10)
}

function formatBlockquote(text: string): string {
  return text
    .trim()
    .split(/\r?\n/)
    .map((line) => (line.trim() ? `> ${line.trim()}` : ">"))
    .join("\n")
}

/**
 * Builds the full Markdown representation of a published post for AI agents,
 * including structured YAML frontmatter, heading, summary, metadata line, and body.
 */
export function buildPostMarkdown({ post, identity }: { post: RawPostDoc; identity: SiteIdentity }): string {
  const baseUrl = (toSingleLine(identity.url) || "https://example.com").replace(/\/+$/, "")
  const title = toSingleLine(post.title) || post.slug
  const postUrl = `${baseUrl}/writing/${post.slug}`
  const author = toSingleLine(identity.name) || toSingleLine(identity.handle)
  const tags = normalizeTags(post.tags)
  const description = toSingleLine(post.meta?.description || post.excerpt)
  const cover = resolvePostCover(post.cover)
  const coverUrl = cover?.url ? resolveUrl(cover.url, baseUrl) : ""

  const frontmatter: string[] = ["---", `title: ${JSON.stringify(title)}`, `url: ${JSON.stringify(postUrl)}`]
  if (author) frontmatter.push(`author: ${JSON.stringify(author)}`)
  if (post.publishedAt) frontmatter.push(`published_at: ${JSON.stringify(post.publishedAt)}`)
  if (post.updatedAt) frontmatter.push(`updated_at: ${JSON.stringify(post.updatedAt)}`)
  if (typeof post.readingTime === "number" && post.readingTime > 0) {
    frontmatter.push(`reading_time_minutes: ${post.readingTime}`)
  }
  if (tags.length > 0) {
    frontmatter.push("tags:")
    for (const tag of tags) {
      frontmatter.push(`  - ${JSON.stringify(tag)}`)
    }
  }
  if (description) frontmatter.push(`description: ${JSON.stringify(description)}`)
  if (coverUrl) frontmatter.push(`cover: ${JSON.stringify(coverUrl)}`)
  frontmatter.push("---")

  const sections: string[] = [frontmatter.join("\n"), `# ${title}`]

  const excerpt = post.excerpt?.trim()
  if (excerpt) {
    sections.push(formatBlockquote(excerpt))
  }

  const publishedDate = formatIsoDate(post.publishedAt)
  const metaParts: string[] = []
  if (publishedDate) metaParts.push(`Published: ${publishedDate}`)
  if (author) metaParts.push(`Author: ${author}`)
  if (typeof post.readingTime === "number" && post.readingTime > 0) {
    metaParts.push(`Reading time: ${post.readingTime} min`)
  }
  if (tags.length > 0) metaParts.push(`Tags: ${tags.join(", ")}`)
  if (metaParts.length > 0) {
    sections.push(metaParts.join(" | "))
  }

  const bodyMarkdown = lexicalToMarkdown(post.body, { baseUrl })
  if (bodyMarkdown) {
    sections.push(bodyMarkdown)
  }

  if (post.faqs?.length) {
    sections.push("## FAQ", ...post.faqs.flatMap((faq) => [`### ${toSingleLine(faq.question)}`, faq.answer.trim()]))
  }

  return `${sections.join("\n\n")}\n`
}
