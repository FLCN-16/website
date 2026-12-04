import type { Discipline } from "@/content/stack"
import type { SiteIdentity } from "@/lib/site-identity"
import type { Post, ProjectEntry, WorkEntry } from "@/lib/types"

export interface LlmsTxtInput {
  identity: SiteIdentity
  workEntries: WorkEntry[]
  posts: Post[]
  projects: ProjectEntry[]
  disciplines: Discipline[]
}

function toSingleLine(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim()
}

function formatLinkItem(label: string, url: string, note?: string | null): string {
  const cleanLabel = toSingleLine(label)
  const cleanUrl = url.trim()
  const cleanNote = toSingleLine(note)
  return `- [${cleanLabel}](${cleanUrl})${cleanNote ? `: ${cleanNote}` : ""}`
}

/**
 * Renders the Markdown index served at `/llms.txt` following the llmstxt.org spec:
 * single H1 site title, blockquote summary, optional top-level details, and H2
 * sections whose items are Markdown file-list links.
 */
export function buildLlmsTxt({ identity, workEntries, posts, projects, disciplines }: LlmsTxtInput): string {
  const baseUrl = (toSingleLine(identity.url) || "https://example.com").replace(/\/+$/, "")
  const name = toSingleLine(identity.name) || toSingleLine(identity.handle) || "Portfolio"
  const role = toSingleLine(identity.role)
  const location = toSingleLine(identity.location)
  const description = toSingleLine(identity.description)
  const email = toSingleLine(identity.email)

  const summaryPrefix = role && location ? `${role} based in ${location}.` : role || (location ? `Based in ${location}.` : "")
  const summary = [summaryPrefix, description].filter(Boolean).join(" ")

  const lines: string[] = [`# ${name}`]

  if (summary) {
    lines.push("", `> ${summary}`)
  }

  if (email) {
    lines.push("", `Contact: ${email}`)
  }

  lines.push(
    "",
    "## Pages",
    formatLinkItem("About", `${baseUrl}/`, "Introduction, career stats, work philosophy, and experience timeline."),
    formatLinkItem("Work", `${baseUrl}/work`, "Selected project case studies covering problem, approach, impact, and stack."),
    formatLinkItem("Projects", `${baseUrl}/projects`, "Side projects, Chrome extensions, mobile apps, and open-source contributions."),
    formatLinkItem("Stack", `${baseUrl}/stack`, "Full tool and technology breakdown with proficiency levels."),
    formatLinkItem("Writing", `${baseUrl}/writing`, "Articles on frontend engineering, architecture, and building at scale."),
    formatLinkItem("Contact", `${baseUrl}/contact`, "Enquiry form and direct contact details."),
  )

  if (workEntries.length > 0) {
    lines.push(
      "",
      "## Selected Work",
      ...workEntries.map((entry) =>
        formatLinkItem(toSingleLine(entry.title) || entry.slug, `${baseUrl}/work/${entry.slug}`, entry.description),
      ),
    )
  }

  if (posts.length > 0) {
    lines.push(
      "",
      "## Writing",
      ...posts.map((post) => formatLinkItem(toSingleLine(post.title) || post.slug, `${baseUrl}/writing/${post.slug}.md`, post.excerpt)),
    )
  }

  if (projects.length > 0) {
    lines.push(
      "",
      "## Projects",
      ...projects.map((project) => {
        const url = toSingleLine(project.liveUrl) || toSingleLine(project.repoUrl) || `${baseUrl}/projects`
        return formatLinkItem(toSingleLine(project.title) || "Project", url, project.description)
      }),
    )
  }

  const stackLines = disciplines.flatMap((discipline) => {
    const tools = discipline.tools.flatMap((t) => (t.maturity === "expert" || t.maturity === "proficient" ? [t.name] : []))
    if (tools.length === 0) return []
    return [formatLinkItem(discipline.name, `${baseUrl}/stack`, tools.join(", "))]
  })

  if (stackLines.length > 0) {
    lines.push("", "## Stack Highlights", ...stackLines)
  }

  return `${lines.join("\n")}\n`
}
