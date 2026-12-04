import { cn } from "@/lib/utils"

interface AvailabilityPillProps {
  available: boolean
  label: string
  className?: string
}

/**
 * The single presentation for the CMS availability datum. Rail, mobile menu
 * and hero all render through this so the site cannot show two different
 * treatments for the same fact. Hidden when the CMS flag marks the owner
 * unavailable (visibility is what the toggle must control) and when the
 * CMS supplies no label.
 */
export function AvailabilityPill({ available, label, className }: AvailabilityPillProps) {
  if (!available || !label) return null

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs",
        "border-primary/40 bg-primary/10 text-primary",
        className,
      )}
    >
      <span
        aria-hidden
        className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse"
      />
      {label}
    </span>
  )
}
