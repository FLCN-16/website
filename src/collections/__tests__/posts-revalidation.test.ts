import { beforeEach, describe, expect, it, vi } from "vitest"

import { Posts } from "../Posts"

const mockRevalidateTag = vi.fn()
const mockRevalidatePath = vi.fn()

vi.mock("next/cache", () => ({
  revalidateTag: (...args: unknown[]) => mockRevalidateTag(...args),
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}))

const mockBroadcast = vi.fn()
let deferred: (() => Promise<void>) | undefined

vi.mock("next/server", () => ({
  after: (task: () => Promise<void>) => {
    deferred = task
  },
}))

vi.mock("@/lib/email/post-broadcast", () => ({
  sendPostBroadcast: (...args: unknown[]) => mockBroadcast(...args),
}))

vi.mock("@payloadcms/richtext-lexical", () => ({
  lexicalEditor: () => ({}),
}))

vi.mock("@/features/code-highlight-feature", () => ({
  CodeHighlightFeature: () => ({}),
}))

type AfterChangeHook = (args: {
  doc: Record<string, unknown>
  previousDoc?: Record<string, unknown>
  operation: "create" | "update"
  req: { payload: { logger: { error: ReturnType<typeof vi.fn> }; update: ReturnType<typeof vi.fn> } }
  context?: Record<string, unknown>
}) => unknown

type AfterDeleteHook = (args: { doc?: Record<string, unknown> }) => unknown

describe("Posts revalidation hooks", () => {
  const afterChange = Posts.hooks!.afterChange![0] as unknown as AfterChangeHook
  const afterDelete = Posts.hooks!.afterDelete![0] as unknown as AfterDeleteHook

  const req = {
    payload: {
      logger: { error: vi.fn() },
      update: vi.fn(),
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("immediately revalidates /writing and post caches when status transitions from draft to published", () => {
    afterChange({
      doc: { id: "1", slug: "isr-post", status: "published" },
      previousDoc: { id: "1", slug: "isr-post", status: "draft" },
      operation: "update",
      req,
    })

    expect(mockRevalidateTag).toHaveBeenCalledWith("posts", { expire: 0 })
    expect(mockRevalidateTag).toHaveBeenCalledWith("post-isr-post", { expire: 0 })
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing")
    expect(mockRevalidatePath).toHaveBeenCalledWith("/")
    expect(mockRevalidatePath).toHaveBeenCalledWith("/llms.txt")
    expect(mockRevalidatePath).toHaveBeenCalledWith("/feed.xml")
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing/isr-post")
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing-md/isr-post")
  })

  it("immediately revalidates /writing and post caches when status transitions from published to draft", () => {
    afterChange({
      doc: { id: "1", slug: "unpublished-post", status: "draft" },
      previousDoc: { id: "1", slug: "unpublished-post", status: "published" },
      operation: "update",
      req,
    })

    expect(mockRevalidateTag).toHaveBeenCalledWith("posts", { expire: 0 })
    expect(mockRevalidateTag).toHaveBeenCalledWith("post-unpublished-post", { expire: 0 })
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing")
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing/unpublished-post")
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing-md/unpublished-post")
  })

  it("revalidates both new and previous slug paths when a published post slug changes", () => {
    afterChange({
      doc: { id: "1", slug: "new-slug", status: "published" },
      previousDoc: { id: "1", slug: "old-slug", status: "published" },
      operation: "update",
      req,
    })

    expect(mockRevalidateTag).toHaveBeenCalledWith("post-new-slug", { expire: 0 })
    expect(mockRevalidateTag).toHaveBeenCalledWith("post-old-slug", { expire: 0 })
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing/new-slug")
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing-md/new-slug")
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing/old-slug")
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing-md/old-slug")
  })

  it("skips cache revalidation for draft-only edits and internal newsletterSentAt stamp updates", () => {
    afterChange({
      doc: { id: "1", slug: "still-draft", status: "draft" },
      previousDoc: { id: "1", slug: "still-draft", status: "draft" },
      operation: "update",
      req,
    })
    afterChange({
      doc: { id: "1", slug: "still-draft", status: "draft" },
      operation: "create",
      req,
    })
    afterChange({
      doc: { id: "1", slug: "live-post", status: "published" },
      previousDoc: { id: "1", slug: "live-post", status: "published" },
      operation: "update",
      req,
      context: { skipNewsletter: true },
    })

    expect(mockRevalidateTag).not.toHaveBeenCalled()
    expect(mockRevalidatePath).not.toHaveBeenCalled()
  })

  it("immediately revalidates when a published post is created or deleted", () => {
    afterChange({
      doc: { id: "2", slug: "fresh-post", status: "published" },
      operation: "create",
      req,
    })
    expect(mockRevalidateTag).toHaveBeenCalledWith("posts", { expire: 0 })
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing")

    vi.clearAllMocks()

    afterDelete({
      doc: { id: "2", slug: "fresh-post", status: "published" },
    })
    expect(mockRevalidateTag).toHaveBeenCalledWith("posts", { expire: 0 })
    expect(mockRevalidateTag).toHaveBeenCalledWith("post-fresh-post", { expire: 0 })
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing")
    expect(mockRevalidatePath).toHaveBeenCalledWith("/writing/fresh-post")
  })

  it("does not throw when called outside a Next.js request context", () => {
    mockRevalidateTag.mockImplementationOnce(() => {
      throw new Error("static generation store missing")
    })

    expect(() =>
      afterChange({
        doc: { id: "1", slug: "cli-post", status: "published" },
        operation: "create",
        req,
      }),
    ).not.toThrow()
  })
})

describe("Posts newsletter stamp", () => {
  const notify = Posts.hooks!.afterChange![1] as unknown as AfterChangeHook

  it.each([
    [true, 1],
    [false, 0],
  ])("when the broadcast returns %s, stamps the post %i times", async (sent, stamps) => {
    mockBroadcast.mockResolvedValueOnce(sent)
    const req = { payload: { logger: { error: vi.fn() }, update: vi.fn() } }

    await notify({ doc: { id: "1", slug: "p", status: "published" }, operation: "create", req })
    await deferred!()

    expect(req.payload.update).toHaveBeenCalledTimes(stamps)
  })
})
