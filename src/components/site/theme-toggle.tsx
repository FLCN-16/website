"use client"

import { useSyncExternalStore } from "react"

import { Moon02Icon, Sun02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"

const subscribe = () => () => {}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )

  if (!mounted) {
    return <div className="size-8" />
  }

  const isDark = resolvedTheme === "dark"

  return (
    <Button variant="ghost" size="icon" title="Toggle theme" onClick={() => setTheme(isDark ? "light" : "dark")}>
      {isDark ? (
        <HugeiconsIcon icon={Sun02Icon} size={16} strokeWidth={1.5} />
      ) : (
        <HugeiconsIcon icon={Moon02Icon} size={16} strokeWidth={1.5} />
      )}
      <span className="sr-only">Toggle theme</span>
    </Button>
  )
}
