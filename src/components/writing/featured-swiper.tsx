"use client"

import { useRef, useState } from "react"

import type { Swiper as SwiperType } from "swiper"
import "swiper/css"
import { A11y, Autoplay, Keyboard } from "swiper/modules"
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
        modules={[A11y, Keyboard, Autoplay]}
        keyboard={{ enabled: true }}
        slidesPerView={1}
        loop
        autoHeight
        autoplay={{
          delay: 5000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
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

      {/* Pill indicators + counter */}
      <div className="flex items-center justify-between px-1">
        <div className="flex gap-1.5 items-center">
          {posts.map((post, i) => (
            <button
              key={post.id}
              type="button"
              onClick={() => swiperRef.current?.slideToLoop(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                i === current ? "w-6 bg-foreground" : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60"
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
