import Link from "next/link"

import { FadeRise } from "@/components/anim/fade-rise"
import { SectionLink } from "@/components/site/section-link"
import { Badge } from "@/components/ui/badge"
import { type WorkEntry } from "@/lib/types"
import { cn } from "@/lib/utils"

interface HomeWorkProps {
  projects: WorkEntry[]
}

const CARD_CLASS =
  "group border border-border transition-colors duration-200 hover:border-foreground/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"

function WorkMeta({ project }: { project: WorkEntry }) {
  return (
    <p className="font-mono text-xs text-muted-foreground">
      {project.ord && <span className="tabular-nums">{project.ord} · </span>}
      {project.category}
    </p>
  )
}

function WorkTags({ tags, className }: { tags: string[]; className?: string }) {
  if (tags.length === 0) return null

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {tags.map((tag) => (
        <Badge key={tag} variant="secondary" className="font-mono text-[11px] py-0 h-5">
          {tag}
        </Badge>
      ))}
    </div>
  )
}

/** The measured outcome of a case study — the one thing a reader should leave with. */
function Impact({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("border-l-2 border-primary-ink pl-5", className)}>
      <p className="font-mono text-xs text-muted-foreground">Impact</p>
      <p className="mt-2 text-foreground">{text}</p>
    </div>
  )
}

function ReadMore() {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground transition-colors group-hover:text-foreground">
      Read Case Study
      <span aria-hidden="true" className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5">
        →
      </span>
    </span>
  )
}

function LeadCase({ project }: { project: WorkEntry }) {
  const impact = project.briefing.impact

  return (
    <Link href={`/work/${project.slug}`} className={cn(CARD_CLASS, "grid", impact && "lg:grid-cols-[3fr_2fr]")}>
      <div className="flex flex-col p-6 md:p-8 lg:p-10">
        <WorkMeta project={project} />
        <h3 className="mt-4 text-2xl md:text-3xl font-semibold tracking-tight leading-tight text-balance">{project.title}</h3>
        <p className="mt-4 max-w-xl text-base text-muted-foreground leading-relaxed">{project.description}</p>
        <WorkTags tags={project.tags} className="mt-6" />
        <div className="mt-8 lg:mt-auto lg:pt-10">
          <ReadMore />
        </div>
      </div>

      {impact && (
        <div className="flex flex-col justify-center border-t border-border bg-muted/40 p-6 md:p-8 lg:border-t-0 lg:border-l lg:p-10">
          <Impact text={impact} className="text-lg md:text-xl font-medium leading-snug" />
        </div>
      )}
    </Link>
  )
}

function SupportingCase({ project }: { project: WorkEntry }) {
  const impact = project.briefing.impact

  return (
    <Link href={`/work/${project.slug}`} className={cn(CARD_CLASS, "flex flex-col p-6 md:p-8")}>
      <WorkMeta project={project} />
      <h3 className="mt-3 text-lg md:text-xl font-semibold tracking-tight leading-snug">{project.title}</h3>
      {impact ? (
        <Impact text={impact} className="mt-5 text-[15px] leading-relaxed" />
      ) : (
        <p className="mt-3 text-[15px] text-muted-foreground leading-relaxed">{project.description}</p>
      )}
      <WorkTags tags={project.tags} className="mt-6" />
      <div className="mt-auto pt-8">
        <ReadMore />
      </div>
    </Link>
  )
}

/**
 * Homepage case studies, evidence first: the lead entry gets a full-width
 * panel with its measured impact beside it, the rest follow as outcome cards.
 */
export function HomeWork({ projects }: HomeWorkProps) {
  if (projects.length === 0) return null

  const [lead, ...rest] = projects

  return (
    <section id="selected-work" className="py-16 md:py-20 lg:py-24">
      <FadeRise>
        <h2 className="mb-10 md:mb-14 text-3xl font-semibold tracking-tight">Selected work</h2>

        <LeadCase project={lead} />

        {rest.length > 0 && (
          <div className={cn("mt-5 grid gap-5", rest.length > 1 && "md:grid-cols-2")}>
            {rest.map((project) => (
              <SupportingCase key={project.slug} project={project} />
            ))}
          </div>
        )}

        <SectionLink href="/work">View All Work</SectionLink>
      </FadeRise>
    </section>
  )
}
