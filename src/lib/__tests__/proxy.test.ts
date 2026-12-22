import { NextRequest } from "next/server"

import { describe, expect, it, vi } from "vitest"

import { proxy, config as proxyConfig } from "@/proxy"

describe("src/proxy", () => {
  it("matches /writing/<slug> and excludes /writing-md/", () => {
    expect(proxyConfig.matcher[0]).toContain("writing-md/")
  })

  it("never makes a network call per page request", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://beta.thefalcon.dev")
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"))

    await proxy(new NextRequest("https://beta.thefalcon.dev/work"))

    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
    vi.unstubAllEnvs()
  })

  it("rewrites LLM requests on /writing/<slug> to /writing-md/<slug> with Vary header", async () => {
    const req = new NextRequest("https://beta.thefalcon.dev/writing/why-companies-are-moving-to-post-quantum-encryption", {
      headers: {
        accept: "text/markdown",
        "user-agent": "ChatGPT-User/1.0",
      },
    })

    const res = await proxy(req)
    expect(res.headers.get("x-middleware-rewrite")).toBe(
      "https://beta.thefalcon.dev/writing-md/why-companies-are-moving-to-post-quantum-encryption",
    )
    expect(res.headers.get("vary")).toBe("Accept, User-Agent")
    expect(res.cookies.get("flcn-consent-required")).toBeUndefined()
  })

  it("passes browser requests on /writing/<slug> through with Vary header and consent cookie", async () => {
    const req = new NextRequest("https://beta.thefalcon.dev/writing/why-companies-are-moving-to-post-quantum-encryption", {
      headers: {
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
        "x-vercel-ip-country": "US",
      },
    })

    const res = await proxy(req)
    expect(res.headers.get("x-middleware-rewrite")).toBeNull()
    expect(res.headers.get("x-middleware-next")).toBe("1")
    expect(res.headers.get("vary")).toBe("Accept, User-Agent")
    expect(res.cookies.get("flcn-consent-required")?.value).toBe("0")
  })
})
