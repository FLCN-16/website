"use client"
import { useCallback, useRef } from "react"
import { useGSAP } from "@gsap/react"
import { gsap } from "gsap"
import { useReducedMotion } from "@/lib/reduced-motion"
import { useSectionInView } from "@/hooks/use-section-in-view"

interface CountUpProps {
  value: string
  className?: string
  duration?: number
}

export function CountUp({ value, className, duration = 1.5 }: CountUpProps) {
  const reduced = useReducedMotion()
  const { ref: inViewRef, inView } = useSectionInView(0.5)
  const spanRef = useRef<HTMLSpanElement>(null)

  const match = value.match(/^(\d+)(.*)$/)
  const num = match ? parseInt(match[1], 10) : null
  const suffix = match ? match[2] : value

  const setRef = useCallback(
    (node: HTMLSpanElement | null) => {
      (spanRef as React.MutableRefObject<HTMLSpanElement | null>).current = node
      inViewRef(node)
    },
    [inViewRef]
  )

  useGSAP(
    () => {
      // Nothing to count up for non-numeric values — leave the real text in place
      if (num === null) return
      if (reduced || !inView || !spanRef.current) return
      const obj = { val: 0 }
      // Zero-out only at animation start: without JS (or before it runs) the
      // real value stays in the markup, so static renders never show zeros
      spanRef.current.textContent = '0' + suffix
      gsap.to(obj, {
        val: num,
        duration,
        ease: "power2.out",
        onUpdate() {
          if (spanRef.current) {
            spanRef.current.textContent = Math.round(obj.val) + suffix
          }
        },
      })
    },
    { dependencies: [inView, reduced, value] }
  )

  return (
    <span
      ref={setRef}
      className={className}
    >
      {value}
    </span>
  )
}
