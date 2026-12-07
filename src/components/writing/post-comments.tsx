"use client"

import dynamic from "next/dynamic"

import { useTheme } from "next-themes"

const Giscus = dynamic(() => import("@giscus/react"), { ssr: false })

export function PostComments({ postId }: { postId: string }) {
  const { resolvedTheme } = useTheme()
  const themeUrl = new URL(
    `/giscus/${resolvedTheme === "dark" ? "dark" : "light"}.css`,
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.thefalcon.dev",
  )

  return (
    <section id="comments" aria-label="Article comments" className="mt-10 border-t border-border pt-6">
      <Giscus
        repo="FLCN-16/website-comments"
        repoId="R_kgDOWKJzEg"
        category="Announcements"
        categoryId="DIC_kwDOWKJzEs4DM4u1"
        mapping="specific"
        term={`post-${postId}`}
        strict="1"
        reactionsEnabled="1"
        theme={themeUrl.href}
        loading="lazy"
        lang="en"
      />
    </section>
  )
}
