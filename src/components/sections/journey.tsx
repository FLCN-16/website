import { FadeRise } from "@/components/anim/fade-rise"
import { Badge } from "@/components/ui/badge"
import { type TimelineEntry } from "@/lib/types"

interface JourneyProps {
  items: TimelineEntry[]
}

function isCurrent(item: TimelineEntry) {
  return !item.end
}

/** Experience as a compact timeline: dates in a narrow column, role first. */
export function Journey({ items }: JourneyProps) {
  if (items.length === 0) return null

  return (
    <section id="journey" className="py-16 md:py-20 lg:py-24">
      <FadeRise>
        <h2 className="mb-10 md:mb-14 text-3xl font-semibold tracking-tight">Where I&apos;ve worked</h2>

        <ol className="border-t border-border">
          {items.map((item) => (
            <li
              key={`${item.company}-${item.start}`}
              className="grid grid-cols-1 gap-3 border-b border-border py-8 md:grid-cols-[10rem_1fr] md:gap-8"
            >
              <div className="flex flex-row items-center gap-3 md:flex-col md:items-start md:gap-2">
                <p className="font-mono text-xs text-muted-foreground tabular-nums">
                  {item.start} – {item.end ?? "Present"}
                </p>
                {isCurrent(item) && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-primary-ink">
                    <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-primary-ink" />
                    Current
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-lg md:text-xl font-semibold tracking-tight leading-snug">{item.role}</h3>
                <p className="mt-1 text-base text-muted-foreground">{item.company}</p>
                {item.summary && <p className="mt-4 max-w-2xl text-[15px] text-muted-foreground leading-relaxed">{item.summary}</p>}
                {item.tags.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="font-mono text-[11px] py-0 h-5">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </FadeRise>
    </section>
  )
}
