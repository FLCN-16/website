import { describe, expect, it, vi } from "vitest"

import { SiteSettings } from "../SiteSettings"

const calls: string[] = []

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("@aws-sdk/client-s3", () => {
  class Command {
    constructor(public input: { Key: string; CopySource?: string }) {}
  }
  return {
    CopyObjectCommand: class CopyObjectCommand extends Command {},
    DeleteObjectCommand: class DeleteObjectCommand extends Command {},
    S3Client: class {
      async send(command: Command) {
        const { Key, CopySource } = command.input
        calls.push(CopySource ? `copy ${CopySource.split("/")[1]} > ${Key}` : `delete ${Key}`)
      }
    },
  }
})

describe("resume replacement", () => {
  it("frees the resume.pdf name before reusing it and deletes the upload last", async () => {
    const payload = {
      findGlobal: async () => ({ resume: { id: "old" } }),
      findByID: async () => ({ filename: "My CV.pdf" }),
      find: async () => ({ docs: [{ id: "old" }] }),
      update: async ({ id, data }: { id: string; data: { filename: string } }) => {
        calls.push(`rename ${id} ${data.filename}`)
      },
    }
    const hook = SiteSettings.hooks!.beforeChange![0] as unknown as (args: unknown) => Promise<unknown>

    await hook({ data: { resume: "new" }, req: { payload } })

    expect(calls).toEqual([
      "copy resume.pdf > resume-old.pdf",
      "rename old resume-old.pdf",
      "copy My%20CV.pdf > resume.pdf",
      "rename new resume.pdf",
      "delete My CV.pdf",
    ])
  })
})
