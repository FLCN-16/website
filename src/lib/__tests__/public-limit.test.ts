import { describe, expect, it } from "vitest"

import { clampPublicLimit } from "@/lib/public-limit"

function run(limit: unknown, req: object = { payloadAPI: "REST" }) {
  return clampPublicLimit({ args: { limit, pagination: false }, operation: "read", req } as never) as {
    limit: unknown
    pagination: boolean
  }
}

describe("clampPublicLimit", () => {
  it.each([
    [0, 20],
    [1000, 20],
    [undefined, 20],
    [-1, 20],
    [6, 6],
  ])("clamps anonymous limit %s to %s", (input, expected) => {
    expect(run(input)).toEqual({ limit: expected, pagination: true })
  })

  it("leaves logged-in and Local API reads alone", () => {
    expect(run(0, { payloadAPI: "REST", user: { id: "1" } }).limit).toBe(0)
    expect(run(0, { payloadAPI: "local" }).limit).toBe(0)
  })
})
