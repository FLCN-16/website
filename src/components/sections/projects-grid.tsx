import Image from "next/image"
import Link from "next/link"
import { type ProjectEntry } from "@/lib/types"
import { Badge } from "@/components/ui/badge"
import { FadeRise } from "@/components/anim/fade-rise"
import { OutboundLink } from "@/components/site/tracked-link"
import cloudflareLoader from "@/lib/cloudflare-image-loader"
import {
  projectCardPoints,
  projectCardTags,
  extraTagCount,
} from "@/lib/projects"
import { cn } from "@/lib/utils"
import { DeferredProjectsCarousel } from "./deferred-projects-carousel"

interface ProjectsGridProps {
  projects: ProjectEntry[]
  showSectionHeader?: boolean
  showViewAll?: boolean
  /** Homepage featured variant: a Swiper carousel instead of a static grid. */
  carousel?: boolean
}

function initials(title: string): string {
  return title
    .split(/\s+/)
    .map((word) => {
      const alpha = word.replace(/^[^a-z0-9]+/i, "")
      return alpha.charAt(0).toUpperCase()
    })
    .filter(Boolean)
    .slice(0, 2)
    .join("")
}

/**
 * Token-only preview tile for projects without CMS media — never invents a
 * screenshot: mono initials on a tinted token background.
 */
function PreviewFallback({ project }: { project: ProjectEntry }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex aspect-[16/9] items-center justify-center overflow-hidden border-b border-border bg-gradient-to-br from-primary/[0.06] via-muted/40 to-background"
    >
      <span className="font-mono text-4xl md:text-5xl font-bold tracking-tight text-primary/25 select-none">
        {initials(project.title)}
      </span>
      {project.category && (
        <span className="absolute bottom-3 right-4 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/50">
          {project.category}
        </span>
      )}
    </div>
  )
}

export function ProjectCard({ project }: { project: ProjectEntry }) {
  const titleHref = project.liveUrl ?? project.repoUrl
  const points = projectCardPoints(project.highlights, project.description)
  const tags = projectCardTags(project.tags)
  const extraTags = extraTagCount(project.tags)

  return (
    <div
      className={cn(
        "group relative flex flex-col h-full border border-border transition-all duration-300",
        "hover:border-foreground/25 hover:-translate-y-0.5 hover:shadow-lg dark:hover:shadow-black/40",
        project.featured && "border-primary/20 hover:border-primary/35"
      )}
    >
      {project.featured && (
        <div className="absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      )}

      {project.cover?.url ? (
        <div className="relative aspect-[16/9] overflow-hidden border-b border-border bg-muted/30">
          <Image
            src={project.cover.url}
            alt={project.cover.alt ?? project.title}
            width={project.cover.width ?? 800}
            height={project.cover.height ?? 450}
            loader={cloudflareLoader}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
          />
        </div>
      ) : (
        <PreviewFallback project={project} />
      )}

      <div className="flex flex-col flex-1 p-5 md:p-6">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {project.featured && (
              <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-primary/80 shrink-0">
                <span className="relative flex size-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
                </span>
                Featured
              </span>
            )}
            {project.category && (
              <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground truncate">
                {project.category}
              </span>
            )}
          </div>
          {(project.startDate || project.endDate) && (
            <span className="font-mono text-[10px] text-muted-foreground/55 shrink-0">
              {project.startDate}
              {project.endDate ? `–${project.endDate}` : ""}
            </span>
          )}
        </div>

        <h3 className="text-base font-semibold leading-snug">
          {titleHref ? (
            <OutboundLink
              url={titleHref}
              context="project_card_title"
              className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="group-hover:text-primary motion-safe:transition-colors">
                {project.title}
              </span>
              <span className="text-[10px] opacity-60 ml-1">↗</span>
            </OutboundLink>
          ) : (
            project.title
          )}
        </h3>

        {project.description && (
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed line-clamp-2">
            {project.description}
          </p>
        )}

        {points.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {points.map((point) => (
              <li
                key={point}
                className="text-[13px] text-muted-foreground/85 leading-relaxed flex gap-2 line-clamp-2"
              >
                <span
                  aria-hidden="true"
                  className="mt-[7px] size-1 rounded-full bg-primary/50 shrink-0"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex-1" />

        {(tags.length > 0 || titleHref) && (
          <div className="mt-5 pt-4 border-t border-border/60 flex items-center justify-between gap-3 flex-wrap">
            {tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 min-w-0 items-center">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="font-mono text-[10px] py-0 h-5">
                    {tag}
                  </Badge>
                ))}
                {extraTags > 0 && (
                  <span className="font-mono text-[10px] text-muted-foreground/55">
                    +{extraTags}
                  </span>
                )}
              </div>
            ) : (
              <div />
            )}

            {titleHref && (
              <div className="flex gap-4 shrink-0">
                {project.liveUrl && (
                  <OutboundLink
                    url={project.liveUrl}
                    context="project_card"
                    className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Live <span className="text-[10px] opacity-70">↗</span>
                  </OutboundLink>
                )}
                {project.repoUrl && (
                  <OutboundLink
                    url={project.repoUrl}
                    context="project_card"
                    className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Code <span className="text-[10px] opacity-70">↗</span>
                  </OutboundLink>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function ProjectsGrid({
  projects,
  showSectionHeader = true,
  showViewAll = false,
  carousel = false,
}: ProjectsGridProps) {
  return (
    <section id="projects" className="py-16 md:py-20 lg:py-24">
      <FadeRise>
        {showSectionHeader && (
          <div className="mb-10 md:mb-14">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-2">
              Projects
            </p>
            <h2 className="text-3xl font-semibold tracking-tight">
              Featured projects
            </h2>
          </div>
        )}

        {/* The carousel renders for any non-empty set — the user wants the
            projects themselves in the slider, not a grid fallback. The static
            grid remains for the /projects index and the empty case. */}
        {carousel && projects.length > 0 ? (
          <DeferredProjectsCarousel
            projects={projects}
            fallback={<ProjectsCarouselFallback projects={projects} />}
          />
        ) : (
          <div className="grid sm:grid-cols-2 gap-5">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}

        {showViewAll && (
          <div className="mt-12 flex justify-start">
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              View All Projects
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
        )}
      </FadeRise>
    </section>
  )
}

function ProjectsCarouselFallback({ projects }: { projects: ProjectEntry[] }) {
  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured projects"
      tabIndex={0}
      className="w-full min-w-0"
    >
      <div className="flex w-full min-w-0 snap-x snap-mandatory gap-5 overflow-x-auto">
        {projects.map((project) => (
          <div
            key={project.id}
            className="w-[86.7%] shrink-0 snap-start sm:w-[61.75%] lg:w-[44.5%]"
          >
            <ProjectCard project={project} />
          </div>
        ))}
      </div>
      <p className="sr-only">Scroll horizontally to browse featured projects.</p>
      <div className="mt-8 h-9" aria-hidden="true" />
    </div>
  )
}
