// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import type { ProjectEntry } from "@/lib/types"

import { ProjectsGrid } from "../projects-grid"

vi.mock("swiper/react", () => ({
  Swiper: ({ children }: { children?: React.ReactNode }) => <div data-testid="swiper">{children}</div>,
  SwiperSlide: ({ children }: { children?: React.ReactNode }) => <div data-testid="swiper-slide">{children}</div>,
}))
vi.mock("swiper/modules", () => ({ A11y: {}, Keyboard: {} }))

const intersectionObservers: Array<{
  callback: IntersectionObserverCallback
  options?: IntersectionObserverInit
}> = []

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
  Object.defineProperty(window, "IntersectionObserver", {
    configurable: true,
    value: class {
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        intersectionObservers.push({ callback, options })
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    },
  })
})

afterEach(() => {
  cleanup()
  intersectionObservers.length = 0
})

async function loadCarouselWhenVisible() {
  const carouselObserver = intersectionObservers.find((observer) => observer.options?.rootMargin === "500px 0px")
  expect(carouselObserver).toBeDefined()
  act(() => {
    carouselObserver!.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
  })
  await waitFor(() => expect(screen.getByTestId("swiper")).toBeTruthy())
}

const base: ProjectEntry = {
  id: "p1",
  title: "GitHub PR Reviewer",
  description:
    "LangChain and Mastra AI agent that ingests a GitHub PR URL, performs structured code review, and posts inline comments via the GitHub API.",
  category: "Agentic AI",
  tags: ["LangChain", "Mastra AI", "GitHub API", "LLM", "Tool-Calling"],
  liveUrl: "https://example.com/live",
  repoUrl: "https://github.com/example/repo",
  highlights: [
    "LangChain and Mastra AI agent that ingests a GitHub PR URL, performs structured code review, and posts inline comments via the GitHub API.",
    "Prompt orchestration, tool-calling pipeline, and GitHub API integration designed end-to-end.",
  ],
}

describe("ProjectsGrid ProjectCard description render", () => {
  it("renders the description exactly once even when a highlight restates it", () => {
    const { container } = render(<ProjectsGrid projects={[base]} />)
    const paragraphs = Array.from(container.querySelectorAll("p")).filter((p) => p.textContent === base.description)
    expect(paragraphs).toHaveLength(1)
  })

  it("shows at most two highlight points and no standalone dash markers", () => {
    const { container } = render(<ProjectsGrid projects={[base]} />)
    const bullets = Array.from(container.querySelectorAll("li"))
    expect(bullets).toHaveLength(1)
    expect(bullets[0].textContent).toBe("Prompt orchestration, tool-calling pipeline, and GitHub API integration designed end-to-end.")
    // no element renders a bare en dash as its entire content
    const orphans = Array.from(container.querySelectorAll("*")).filter((el) => el.textContent === "–" && el.children.length === 0)
    expect(orphans).toHaveLength(0)
  })

  it("caps tag chips at three with an overflow count", () => {
    render(<ProjectsGrid projects={[base]} />)
    expect(screen.queryByText("LangChain")).not.toBeNull()
    expect(screen.queryByText("Mastra AI")).not.toBeNull()
    expect(screen.queryByText("GitHub API")).not.toBeNull()
    expect(screen.queryByText("LLM")).toBeNull()
    expect(screen.queryByText("Tool-Calling")).toBeNull()
    expect(screen.queryByText("+2")).not.toBeNull()
  })

  it("renders a token-only preview fallback when the project has no cover", () => {
    render(<ProjectsGrid projects={[base]} />)
    // mono initials of "GitHub PR Reviewer"
    expect(screen.queryByText("GP")).not.toBeNull()
  })

  it("renders the cover image through the media pipeline when present", () => {
    const withCover: ProjectEntry = {
      ...base,
      id: "p2",
      cover: {
        url: "/uploads/kanban-tab.jpg",
        width: 1200,
        height: 675,
        alt: "Kanban Tab preview",
      },
    }
    process.env.NEXT_PUBLIC_MEDIA_URL = "https://media.thefalcon.dev"
    const { container } = render(<ProjectsGrid projects={[withCover]} />)
    const img = container.querySelector("img")
    expect(img).not.toBeNull()
    expect(img?.getAttribute("alt")).toBe("Kanban Tab preview")
    delete process.env.NEXT_PUBLIC_MEDIA_URL
  })

  it("keeps the heading distinct from the /projects page h1 (no verbatim reuse)", () => {
    render(<ProjectsGrid projects={[base]} />)
    const h2 = screen.getByRole("heading", { level: 2 })
    expect(h2.textContent).toBe("Featured projects")
    expect(screen.queryByRole("heading", { name: "Things I've shipped" })).toBeNull()
  })
})

const kanban: ProjectEntry = { ...base, id: "p2", title: "Kanban Tab" }
const study: ProjectEntry = { ...base, id: "p3", title: "Study.IQ" }

describe("ProjectsGrid carousel variant", () => {
  it("uses a scrollable server-rendered fallback, then loads the carousel near the viewport", async () => {
    render(<ProjectsGrid projects={[base, kanban, study]} carousel />)

    expect(screen.queryByTestId("swiper")).toBeNull()
    expect(screen.getByRole("region", { name: "Featured projects" }).getAttribute("tabindex")).toBe("0")
    expect(
      screen.getAllByRole("link", {
        name: /GitHub PR Reviewer|Kanban Tab|Study\.IQ/,
      }),
    ).toHaveLength(3)

    await loadCarouselWhenVisible()
    expect(screen.getAllByTestId("swiper-slide")).toHaveLength(3)
    for (const title of [base.title, kanban.title, study.title]) {
      expect(screen.getAllByText(title)).toHaveLength(1)
    }
  })

  it("exposes a labelled carousel region with accessible navigation buttons after loading", async () => {
    render(<ProjectsGrid projects={[base, kanban, study]} carousel />)
    await loadCarouselWhenVisible()
    expect(screen.getByRole("region", { name: "Featured projects" })).not.toBeNull()
    expect(screen.getByRole("button", { name: "Previous projects" })).not.toBeNull()
    expect(screen.getByRole("button", { name: "Next projects" })).not.toBeNull()
  })

  it("keeps the /projects index as a static grid with no carousel", () => {
    render(<ProjectsGrid projects={[base, kanban, study]} showSectionHeader={false} />)
    expect(screen.queryByTestId("swiper")).toBeNull()
    expect(screen.queryByRole("button", { name: "Previous projects" })).toBeNull()
  })

  it("renders the swiper even with fewer than three projects", async () => {
    render(<ProjectsGrid projects={[base, kanban]} carousel />)
    await loadCarouselWhenVisible()
    expect(screen.getAllByTestId("swiper-slide")).toHaveLength(2)
  })

  it("renders the swiper with a single project instead of a grid fallback", async () => {
    render(<ProjectsGrid projects={[base]} carousel />)
    await loadCarouselWhenVisible()
    expect(screen.getAllByTestId("swiper-slide")).toHaveLength(1)
  })
})
