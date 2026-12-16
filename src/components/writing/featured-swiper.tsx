"use client"

import { useRef, useState } from "react"

import type { Swiper as SwiperType } from "swiper"
import "swiper/css"
import { A11y, Keyboard } from "swiper/modules"
import { Swiper, SwiperSlide } from "swiper/react"

import type { Post } from "@/lib/types"

import { FeaturedCard } from "./featured-card"

interface FeaturedSwiperProps {
  posts: Post[]
}

export function FeaturedSwiper({ posts }: FeaturedSwiperProps) {
  const [current, setCurrent] = useState(0)
  const swiperRef = useRef<SwiperType | null>(null)

  if (posts.length === 0) return null
  if (posts.length === 1) return <FeaturedCard post={posts[0]} wide preload />

  return (
    <div className="space-y-3 w-full min-w-0">
      <Swiper
        modules={[A11y, Keyboard]}
        keyboard={{ enabled: true }}
        slidesPerView={1}
        loop
        autoHeight
        onSwiper={(s) => {
          swiperRef.current = s
        }}
        onSlideChange={(s) => setCurrent(s.realIndex)}
        className="w-full min-w-0"
      >
        {posts.map((post, index) => (
          <SwiperSlide key={post.id}>
            <FeaturedCard post={post} wide preload={index === 0} />
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Slide indicators + counter */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 items-center">
          {posts.map((post, i) => (
            <button
              key={post.id}
              type="button"
              onClick={() => swiperRef.current?.slideToLoop(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === current ? "true" : undefined}
              className={`h-0.5 w-6 cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring ${
                i === current ? "bg-foreground" : "bg-muted-foreground/30 hover:bg-muted-foreground/60"
              }`}
            />
          ))}
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {String(current + 1).padStart(2, "0")} / {String(posts.length).padStart(2, "0")}
        </span>
      </div>
    </div>
  )
}
