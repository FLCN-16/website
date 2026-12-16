import { FadeRise } from "@/components/anim/fade-rise"

interface PhilosophyProps {
  heading: string
  pillars: Array<{ title: string; body: string }>
}

export function Philosophy({ heading, pillars }: PhilosophyProps) {
  return (
    <section id="philosophy" className="py-16 md:py-20 lg:py-24">
      <FadeRise>
        {/* Section header */}
        <h2 className="text-3xl font-semibold tracking-tight">{heading}</h2>

        {/* Pillars grid — 1 → 2 → 3 columns, no 1-to-3 jump at 768px */}
        <div className="mt-10 md:mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {pillars.map((pillar) => (
            <div key={`${pillar.title}:${pillar.body}`} className="border-t border-border pt-5">
              <h3 className="text-lg font-semibold">{pillar.title}</h3>
              <p className="text-muted-foreground text-sm mt-2 leading-relaxed">{pillar.body}</p>
            </div>
          ))}
        </div>
      </FadeRise>
    </section>
  )
}
