import { FadeRise } from "@/components/anim/fade-rise"
import type { CertificationEntry, EducationEntry } from "@/lib/types"
import { cn } from "@/lib/utils"

interface BackgroundProps {
  education: EducationEntry[]
  certifications: CertificationEntry[]
}

const STATUS_LABELS: Record<string, string> = {
  completed: "Completed",
  ongoing: "Ongoing",
  expected: "Expected",
}

const ROW_CLASS = "flex items-start justify-between gap-4 border-b border-border py-4"

function dateRange(item: EducationEntry) {
  if (item.start && item.end) return `${item.start} – ${item.end}`
  if (item.start) return `${item.start} – Present`
  return item.end ?? ""
}

function educationMeta(item: EducationEntry) {
  const status = item.status ? (STATUS_LABELS[item.status] ?? item.status) : ""
  return [item.institution, item.location, status, item.gpa].filter(Boolean).join(" · ")
}

function EducationRow({ item }: { item: EducationEntry }) {
  return (
    <li className={ROW_CLASS}>
      <div className="min-w-0">
        <p className="text-[15px] font-medium leading-snug text-foreground">{item.degree}</p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">{educationMeta(item)}</p>
      </div>
      <span className="shrink-0 pt-0.5 font-mono text-xs text-muted-foreground tabular-nums">{dateRange(item)}</span>
    </li>
  )
}

function CertificationRow({ item }: { item: CertificationEntry }) {
  const content = (
    <>
      <div className="min-w-0">
        <p className="text-[15px] font-medium leading-snug text-foreground">{item.name}</p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">{item.issuer}</p>
      </div>
      <span className="flex shrink-0 items-center gap-2 pt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
        {item.year}
        {item.credentialUrl && (
          <span aria-hidden="true" className="transition-colors group-hover:text-foreground">
            ↗
          </span>
        )}
      </span>
    </>
  )

  if (!item.credentialUrl) return <li className={ROW_CLASS}>{content}</li>

  return (
    <li>
      <a
        href={item.credentialUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          ROW_CLASS,
          "group transition-colors hover:bg-muted/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        )}
      >
        {content}
      </a>
    </li>
  )
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="border-b border-border pb-4 text-base font-semibold">{title}</h3>
      <ul>{children}</ul>
    </div>
  )
}

/**
 * Education and certifications in one band. Both are supporting facts, so
 * they share a section instead of taking a full-height section each.
 */
export function Background({ education, certifications }: BackgroundProps) {
  if (education.length === 0 && certifications.length === 0) return null

  const hasBoth = education.length > 0 && certifications.length > 0

  return (
    <section id="background" className="py-16 md:py-20 lg:py-24">
      <FadeRise>
        <h2 className="mb-10 md:mb-14 text-3xl font-semibold tracking-tight">Background</h2>

        <div className={cn("grid gap-x-12 gap-y-12", hasBoth && "lg:grid-cols-2")}>
          {education.length > 0 && (
            <Column title="Education">
              {education.map((item) => (
                <EducationRow key={item.id} item={item} />
              ))}
            </Column>
          )}
          {certifications.length > 0 && (
            <Column title="Certifications">
              {certifications.map((item) => (
                <CertificationRow key={item.id} item={item} />
              ))}
            </Column>
          )}
        </div>
      </FadeRise>
    </section>
  )
}
