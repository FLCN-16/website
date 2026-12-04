"use client"
import { useCallback, useEffect, useState } from "react"

export function useSectionInView(threshold = 0.15) {
  const [inView, setInView] = useState(false)
  const [node, setNode] = useState<HTMLElement | null>(null)

  const ref = useCallback((element: HTMLElement | null) => setNode(element), [])

  useEffect(() => {
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [node, threshold])

  return { ref, inView }
}
