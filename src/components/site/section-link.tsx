import Link from "next/link"

interface SectionLinkProps {
  href: string
  children: React.ReactNode
}

/**
 * "View all" link that closes a homepage section. The label stays small, but
 * the hit region is 44px tall so it is comfortable to tap.
 */
export function SectionLink({ href, children }: SectionLinkProps) {
  return (
    <div className="mt-8 flex justify-start">
      <Link
        href={href}
        className="group inline-flex min-h-11 items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {children}
        <span aria-hidden="true" className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5">
          →
        </span>
      </Link>
    </div>
  )
}
