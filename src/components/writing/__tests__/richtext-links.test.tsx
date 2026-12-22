import type { ReactElement } from "react"

import { describe, expect, it } from "vitest"

import { richTextConverters } from "../richtext-converters"

const converters = richTextConverters({ defaultConverters: {} } as never)
const link = converters.link as unknown as (args: unknown) => ReactElement<{ href: string }>

describe("internal rich text links", () => {
  it.each([
    ["posts", { slug: "a" }, "/writing/a"],
    ["work", { slug: "a" }, "/work/a"],
    ["pages", { slug: "a", template: "legal" }, "/legal/a"],
    ["pages", { slug: "a", template: "basic" }, "/page/a"],
    ["posts", "unpopulated-id", "#"],
  ])("resolves a %s link", (relationTo, value, href) => {
    const node = { fields: { linkType: "internal", doc: { relationTo, value } }, children: [] }
    expect(link({ node, nodesToJSX: () => [] }).props.href).toBe(href)
  })
})
