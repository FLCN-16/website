import { cn } from "@/lib/utils"

interface AvailabilityPillProps {
  available: boolean
  label: string
  className?: string
}

/**
 * The single presentation for the CMS availability datum. Rail, mobile menu
 * and hero all render through this so the site cannot show two different
 * treatments for the same fact. Muted when unavailable, positive when open;
 * renders nothing when the CMS supplies no label.
 */
export function AvailabilityPill({ available, label, className }: AvailabilityPillProps) {
  if (!label) return null

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs",
        available
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-border text-muted-foreground",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          available ? "bg-primary motion-safe:animate-pulse" : "bg-muted-foreground/40",
        )}
      />
      {label}
    </span>
  )
}
