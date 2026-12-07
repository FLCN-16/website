"use client"

import { useState } from "react"

import dynamic from "next/dynamic"

import { useTheme } from "next-themes"

const Giscus = dynamic(() => import("@giscus/react"), { ssr: false })

function openOnSignInReturn(details: HTMLDetailsElement | null) {
  if (details && new URLSearchParams(window.location.search).has("giscus")) details.open = true
}

export function PostComments({ postId }: { postId: string }) {
  const [hasOpened, setHasOpened] = useState(false)
  const { resolvedTheme } = useTheme()

  return (
    <details
      id="comments"
      ref={openOnSignInReturn}
      onToggle={(event) => {
        if (event.currentTarget.open) setHasOpened(true)
      }}
      className="group mt-10 border-y border-border py-4"
    >
      <summary className="w-fit cursor-pointer rounded-sm py-1 text-sm font-medium hover:text-primary focus-visible:outline-2 focus-visible:outline-ring">
        <span className="group-open:hidden">Show comments</span>
        <span className="hidden group-open:inline">Hide comments</span>
      </summary>
      {hasOpened && (
        <div className="mt-5">
          <Giscus
            repo="FLCN-16/website-comments"
            repoId="R_kgDOWKJzEg"
            category="Announcements"
            categoryId="DIC_kwDOWKJzEs4DM4u1"
            mapping="specific"
            term={`post-${postId}`}
            strict="1"
            reactionsEnabled="1"
            theme={resolvedTheme === "dark" ? "dark" : "light"}
            lang="en"
          />
        </div>
      )}
    </details>
  )
}
