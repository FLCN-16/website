"use client"

import { Download01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useSiteIdentity } from "@/components/providers/site-identity-provider"
import { AvailabilityPill } from "@/components/site/availability-pill"
import { NavLinks } from "@/components/site/nav-links"
import { ThemeToggle } from "@/components/site/theme-toggle"
import { Separator } from "@/components/ui/separator"
import { trackEvent } from "@/lib/analytics"

export function Rail() {
  const identity = useSiteIdentity()
  const locationLine = `${identity.location.split(",")[0].toUpperCase()} · ${identity.timezone}`
  const copyrightDomain = identity.url.replace("https://", "").toUpperCase()
  const { resumeUrl, status } = identity
  const year = new Date().getFullYear()

  return (
    <aside className="fixed left-0 top-0 h-screen w-[240px] border-r border-border bg-background hidden lg:flex flex-col p-6 gap-4">
      {/* Identity block */}
      <div className="flex flex-col gap-2">
        <span className="font-mono text-sm font-medium text-foreground">{identity.name}</span>
        <span className="font-mono text-xs text-muted-foreground">{identity.role}</span>
      </div>

      <Separator />

      {/* Status pill — hidden when the CMS availability flag is off */}
      <AvailabilityPill available={status.available} label={status.label} />

      <NavLinks />

      {/* Bottom block */}
      <div className="mt-auto flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {resumeUrl && (
            <a
              href={resumeUrl}
              download
              onClick={() =>
                trackEvent({
                  event: "file_download",
                  file_name: resumeUrl.split("/").pop() ?? "resume",
                  location: "rail",
                })
              }
              className="group inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-sm"
            >
              <HugeiconsIcon
                icon={Download01Icon}
                size={12}
                strokeWidth={1.5}
                className="motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5"
              />
              RÉSUMÉ.PDF
            </a>
          )}
        </div>
        <span className="font-mono text-xs text-muted-foreground">{locationLine}</span>
        <span className="font-mono text-xs text-muted-foreground">
          © {year} {copyrightDomain}
        </span>
      </div>
    </aside>
  )
}
