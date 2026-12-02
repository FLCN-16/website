"use client"

import { useRef, useState, useSyncExternalStore } from "react"
import { Swiper, SwiperSlide } from "swiper/react"
import { A11y, Keyboard } from "swiper/modules"
import type { Swiper as SwiperType } from "swiper"
import "swiper/css"

import type { ProjectEntry } from "@/lib/types"
import { ProjectCard } from "./projects-grid"

/**
 * Homepage Featured Projects carousel. 2.2 slides per view on desktop (two
 * full cards plus a 20% peek of the next card), 1.6 on tablets and ~1.15 on
 * phones. The peek renders inside the capped content column — the swiper
 * viewport is the column itself, so nothing extends past the container and
 * no horizontal page overflow is possible.
 */
export function ProjectsCarousel({ projects }: { projects: ProjectEntry[] }) {
  const swiperRef = useRef<SwiperType | null>(null)
  const [index, setIndex] = useState(0)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)
  const reduceMotion = useReducedMotion()

  const sync = (s: SwiperType) => {
    setIndex(s.realIndex)
    setAtStart(s.isBeginning)
    setAtEnd(s.isEnd)
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured projects"
      className="w-full min-w-0"
    >
      <Swiper
        modules={[A11y, Keyboard]}
        keyboard={{ enabled: true, onlyInViewport: true }}
        grabCursor
        speed={reduceMotion ? 0 : 500}
        slidesPerView={1.15}
        spaceBetween={20}
        breakpoints={{
          640: { slidesPerView: 1.6 },
          1024: { slidesPerView: 2.2 },
        }}
        onSwiper={(s) => {
          swiperRef.current = s
          sync(s)
        }}
        onSlideChange={sync}
        onSnapIndexChange={sync}
        className="w-full min-w-0"
      >
        {projects.map((project) => (
          <SwiperSlide key={project.id} className="!h-auto">
            <ProjectCard project={project} />
          </SwiperSlide>
        ))}
      </Swiper>

      <div className="mt-8 flex items-center justify-between gap-4">
        <p aria-live="polite" className="font-mono text-xs text-muted-foreground tabular-nums">
          {String(index + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
        </p>
        <div className="flex items-center gap-2">
          <NavButton
            label="Previous projects"
            onClick={() => swiperRef.current?.slidePrev()}
            disabled={atStart}
          >
            ←
          </NavButton>
          <NavButton
            label="Next projects"
            onClick={() => swiperRef.current?.slideNext()}
            disabled={atEnd}
          >
            →
          </NavButton>
        </div>
      </div>
    </div>
  )
}

function NavButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="size-9 inline-flex items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-foreground/40 disabled:opacity-30 disabled:pointer-events-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {children}
    </button>
  )
}

/** Track (prefers-reduced-motion) so the carousel jumps instead of easing. */
const reducedMotionQuery = "(prefers-reduced-motion: reduce)"

function subscribeReducedMotion(onChange: () => void): () => void {
  const mq = window.matchMedia(reducedMotionQuery)
  mq.addEventListener("change", onChange)
  return () => mq.removeEventListener("change", onChange)
}

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () =>
      typeof window.matchMedia === "function" &&
      window.matchMedia(reducedMotionQuery).matches,
    () => false
  )
}
