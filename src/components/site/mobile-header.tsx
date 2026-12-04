"use client"

import { useState } from "react"

import Link from "next/link"

import { Download01Icon, Menu01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useSiteIdentity } from "@/components/providers/site-identity-provider"
import { AvailabilityPill } from "@/components/site/availability-pill"
import { Logo } from "@/components/site/logo"
import { NavLinks } from "@/components/site/nav-links"
import { ThemeToggle } from "@/components/site/theme-toggle"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { trackEvent } from "@/lib/analytics"

export function MobileHeader() {
  const identity = useSiteIdentity()
  const { resumeUrl, status } = identity
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 h-14 px-6 flex items-center justify-between border-b border-border/60 bg-background/70 backdrop-blur-md supports-backdrop-filter:backdrop-blur-md lg:hidden">
      <Link href="/" aria-label="Go to home">
        <Logo className="h-7 w-auto text-foreground" />
      </Link>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Open navigation menu">
            <HugeiconsIcon icon={Menu01Icon} size={18} strokeWidth={1.5} />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[260px] p-6 flex flex-col gap-4">
          {/* Identity */}
          <div className="flex flex-col gap-1 pt-2">
            <span className="font-sans text-lg font-semibold tracking-tight text-foreground">{identity.name}</span>
            <span className="font-mono text-xs text-muted-foreground">{identity.role}</span>
          </div>

          {/* Status pill — hidden when the CMS availability flag is off */}
          <AvailabilityPill available={status.available} label={status.label} />

          <NavLinks mobile onNavigate={() => setOpen(false)} />

          {/* Bottom */}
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
                      location: "mobile_menu",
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
            {/* Rail parity: location and copyright live on desktop rail, so they
                appear here too — no fact is desktop-only below lg */}
            <span className="font-mono text-xs text-muted-foreground">
              {identity.location.split(",")[0].toUpperCase()} · {identity.timezone}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              © {new Date().getFullYear()} {identity.url.replace("https://", "").toUpperCase()}
            </span>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  )
}
