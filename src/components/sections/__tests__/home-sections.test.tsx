// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it } from "vitest"

import type { CertificationEntry, EducationEntry, WorkEntry } from "@/lib/types"

import { Background } from "../background"
import { HomeWork } from "../home-work"

// jsdom has neither API; FadeRise's hooks need them
beforeAll(() => {
  if (!window.matchMedia) {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }),
    })
  }
  if (!("IntersectionObserver" in window)) {
    ;(window as unknown as Record<string, unknown>).IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    }
  }
})

function workEntry(overrides: Partial<WorkEntry> & { slug: string; title: string }): WorkEntry {
  return {
    id: overrides.slug,
    category: "Platform Engineering",
    ord: "01",
    tags: ["Next.js"],
    description: `${overrides.title} description`,
    briefing: { problem: "", approach: [], impact: "", quote: "" },
    stack: [],
    ...overrides,
  }
}

const education: EducationEntry[] = [{ id: "e1", institution: "Amity University Online", degree: "Bachelor of Computer Application" }]
const certifications: CertificationEntry[] = [
  { id: "c1", name: "MongoDB Associate Developer", issuer: "MongoDB", year: "2025", credentialUrl: "https://example.com/cert" },
  { id: "c2", name: "System Design", issuer: "Udemy", year: "2025" },
]

afterEach(cleanup)

describe("HomeWork", () => {
  it("renders nothing when there are no case studies", () => {
    const { container } = render(<HomeWork projects={[]} />)
    expect(container.innerHTML).toBe("")
  })

  it("links every case study to its page", () => {
    render(<HomeWork projects={[workEntry({ slug: "lead", title: "Lead" }), workEntry({ slug: "second", title: "Second" })]} />)
    expect(screen.getByRole("link", { name: /Lead/ }).getAttribute("href")).toBe("/work/lead")
    expect(screen.getByRole("link", { name: /Second/ }).getAttribute("href")).toBe("/work/second")
  })

  it("shows the measured impact of the lead case study", () => {
    const briefing = { problem: "", approach: [], impact: "9x web conversion lift", quote: "" }
    render(<HomeWork projects={[workEntry({ slug: "lead", title: "Lead", briefing })]} />)
    expect(screen.getByText("9x web conversion lift")).not.toBeNull()
    expect(screen.getByText("Impact")).not.toBeNull()
  })

  it("omits the impact label and falls back to the description when a case study has no impact", () => {
    render(<HomeWork projects={[workEntry({ slug: "lead", title: "Lead" }), workEntry({ slug: "second", title: "Second" })]} />)
    expect(screen.queryByText("Impact")).toBeNull()
    expect(screen.getByText("Second description")).not.toBeNull()
  })
})

describe("Background", () => {
  it("renders nothing when both lists are empty", () => {
    const { container } = render(<Background education={[]} certifications={[]} />)
    expect(container.innerHTML).toBe("")
  })

  it("renders only the column that has entries", () => {
    render(<Background education={education} certifications={[]} />)
    expect(screen.getByRole("heading", { level: 3, name: "Education" })).not.toBeNull()
    expect(screen.queryByRole("heading", { level: 3, name: "Certifications" })).toBeNull()
  })

  it("links a certification only when it has a credential URL", () => {
    render(<Background education={education} certifications={certifications} />)
    const links = screen.getAllByRole("link")
    expect(links).toHaveLength(1)
    expect(links[0].getAttribute("href")).toBe("https://example.com/cert")
    expect(links[0].getAttribute("rel")).toBe("noopener noreferrer")
  })
})
