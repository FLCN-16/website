"use client"

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react"
import type { ProjectEntry } from "@/lib/types"

interface DeferredProjectsCarouselProps {
  projects: ProjectEntry[]
  fallback: ReactNode
}

type ProjectsCarouselComponent = ComponentType<{ projects: ProjectEntry[] }>

export function DeferredProjectsCarousel({
  projects,
  fallback,
}: DeferredProjectsCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [Carousel, setCarousel] = useState<ProjectsCarouselComponent | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let active = true
    const loadCarousel = async () => {
      try {
        const carouselModule = await import("./projects-carousel")
        if (active) setCarousel(() => carouselModule.ProjectsCarousel)
      } catch (error) {
        if (active) console.error("Failed to load the projects carousel.", error)
      }
    }

    if (!("IntersectionObserver" in window)) {
      void loadCarousel()
      return () => {
        active = false
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          observer.disconnect()
          void loadCarousel()
        }
      },
      { rootMargin: "500px 0px" }
    )
    observer.observe(container)

    return () => {
      active = false
      observer.disconnect()
    }
  }, [])

  return (
    <div ref={containerRef}>
      {Carousel ? <Carousel projects={projects} /> : fallback}
    </div>
  )
}
