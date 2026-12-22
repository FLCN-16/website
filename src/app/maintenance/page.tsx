import { redirect } from "next/navigation"

import { getCachedSiteSettings } from "@/lib/data"
import { buildIdentity } from "@/lib/site-identity"

export const revalidate = false

export async function generateMetadata() {
  const settings = await getCachedSiteSettings()
  const identity = buildIdentity(settings)
  return {
    title: "Under Maintenance",
    description: `${identity.name}'s site is temporarily under maintenance. Check back soon.`,
    robots: { index: false, follow: false },
  }
}

export default async function MaintenancePage() {
  const settings = await getCachedSiteSettings()
  const identity = buildIdentity(settings)
  // CMS unreachable — assume maintenance is active
  const enabled = settings?.maintenanceMode?.enabled ?? true
  const message = settings?.maintenanceMode?.message || "We're doing some work on the site. We'll be back shortly."

  if (!enabled) redirect("/")

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm flex flex-col gap-6">
        {/* Identity */}
        <div className="flex flex-col gap-1">
          <span className="font-sans font-semibold text-sm text-foreground">{identity.name}</span>
          <span className="font-mono text-xs text-muted-foreground">{identity.role}</span>
        </div>

        {/* Status pill — same style as rail.tsx */}
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border px-2.5 py-1">
          <span className="text-primary text-xs leading-none motion-safe:animate-pulse">●</span>
          <span className="font-mono text-xs text-muted-foreground">UNDER MAINTENANCE</span>
        </div>

        {/* Message */}
        <p className="font-sans text-sm text-muted-foreground leading-relaxed">{message}</p>

        {/* Footer note */}
        <span className="font-mono text-xs text-muted-foreground/60">Check back soon.</span>
      </div>
    </main>
  )
}
