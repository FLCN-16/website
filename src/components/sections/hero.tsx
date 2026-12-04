"use client"

import { CountUp } from "@/components/anim/count-up"
import { FadeRise } from "@/components/anim/fade-rise"
import { MaskReveal } from "@/components/anim/mask-reveal"
import { AvailabilityPill } from "@/components/site/availability-pill"
import { TrackedLink } from "@/components/site/tracked-link"
import { Button } from "@/components/ui/button"
import { parseAccentLine } from "@/lib/parse-accent-line"
import { statCellClasses, statGridClasses } from "@/lib/stat-cell"

interface StatCellProps {
  stat: { value: string; label: string }
  index: number
}

// Borders derive from the cell index so any CMS stat count renders correct dividers
function StatCell({ stat, index: i }: StatCellProps) {
  return (
    <div className={statCellClasses(i)}>
      <div className="text-3xl md:text-4xl font-mono font-bold text-foreground tabular-nums">
        <CountUp value={stat.value} />
      </div>
      <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mt-1.5">{stat.label}</p>
    </div>
  )
}

interface HeroProps {
  eyebrow: string
  headline: string
  subheadline: string
  status: { available: boolean; label: string }
  stats: Array<{ value: string; label: string }>
  primaryCta: { label: string; href: string }
  secondaryCta: { label: string; href: string }
}

export function Hero({ eyebrow, headline, subheadline, status, stats, primaryCta, secondaryCta }: HeroProps) {
  const lineOccurrences = new Map<string, number>()
  const headlineLines = headline.split("\n").map((line) => {
    const occurrence = lineOccurrences.get(line) ?? 0
    lineOccurrences.set(line, occurrence + 1)
    return { line, key: JSON.stringify([line, occurrence]) }
  })

  return (
    <section id="hero" className="relative overflow-hidden pt-6 pb-16 md:pt-8 md:pb-20 lg:pb-24">
      {/* Dot grid background */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: "radial-gradient(circle, color-mix(in oklch, var(--foreground) 8%, transparent) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 40%, transparent 100%)",
          maskImage: "linear-gradient(to bottom, black 0%, black 40%, transparent 100%)",
        }}
      />
      <FadeRise className="relative z-10">
        {/* Top bar — eyebrow + status */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-border">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {eyebrow}
          </p>
          {/* Hidden when unavailable — one treatment for one datum */}
          <AvailabilityPill available={status.available} label={status.label} />
        </div>

        {/* Headline — each \n becomes its own animated line */}
        <div className="mt-8 md:mt-10">
          <MaskReveal as="h1" className="text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tighter leading-[1.1] text-balance">
            {headlineLines.map(({ line, key }) => (
              <span key={key} className="block overflow-hidden">
                <span className="mask-line block">
                  {parseAccentLine(line).map((seg, segIdx) =>
                    seg.accent ? (
                      <span key={`${segIdx}-${seg.text}`} className="text-primary">
                        {seg.text}
                      </span>
                    ) : (
                      seg.text
                    ),
                  )}
                </span>
              </span>
            ))}
          </MaskReveal>
        </div>

        {/* Subheadline + CTAs row */}
        <div className="mt-8 md:mt-10 flex flex-col lg:flex-row lg:items-end gap-6 lg:gap-16">
          <p className="text-lg text-muted-foreground leading-relaxed lg:max-w-xl">{subheadline}</p>
          <div className="flex flex-wrap gap-3 lg:ml-auto lg:shrink-0">
            <Button asChild variant="default" size="lg">
              <TrackedLink
                href={primaryCta.href}
                event={{
                  event: "cta_click",
                  cta_label: primaryCta.label,
                  cta_location: "hero",
                  destination: primaryCta.href,
                }}
              >
                {primaryCta.label}
              </TrackedLink>
            </Button>
            <Button asChild variant="outline" size="lg">
              <TrackedLink
                href={secondaryCta.href}
                event={{
                  event: "cta_click",
                  cta_label: secondaryCta.label,
                  cta_location: "hero",
                  destination: secondaryCta.href,
                }}
              >
                {secondaryCta.label}
              </TrackedLink>
            </Button>
          </div>
        </div>

        {/* Stats strip — column count and borders derive from the stat count */}
        <div className={`mt-12 md:mt-14 lg:mt-16 ${statGridClasses(stats.length)}`}>
          {stats.map((stat, i) => (
            <StatCell key={stat.label} stat={stat} index={i} />
          ))}
        </div>
      </FadeRise>
    </section>
  )
}
