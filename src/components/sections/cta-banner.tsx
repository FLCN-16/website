import { FadeRise } from "@/components/anim/fade-rise"
import { TrackedLink } from "@/components/site/tracked-link"
import { Button } from "@/components/ui/button"

interface CtaBannerProps {
  eyebrow: string
  heading: string
  body: string
  primaryCta: { label: string; href: string }
  secondaryCta?: { label: string; href: string }
}

export function CtaBanner({ eyebrow, heading, body, primaryCta, secondaryCta }: CtaBannerProps) {
  return (
    <section id="cta-banner" className="py-20 md:py-24 lg:py-28 border-t border-border">
      <FadeRise>
        {/* Left-aligned like every other section: heading left, pitch and actions right */}
        <div className="grid gap-8 lg:grid-cols-2 lg:items-end lg:gap-16">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">{eyebrow}</p>
            <h2 className="mt-3 text-4xl md:text-5xl font-semibold tracking-tighter leading-[1.1] text-balance">{heading}</h2>
          </div>

          <div>
            <p className="max-w-xl text-lg text-muted-foreground leading-relaxed">{body}</p>

            <div className="mt-8 flex gap-3 flex-wrap">
              <Button asChild variant="default" size="lg">
                <TrackedLink
                  href={primaryCta.href}
                  event={{
                    event: "cta_click",
                    cta_label: primaryCta.label,
                    cta_location: "cta_banner",
                    destination: primaryCta.href,
                  }}
                >
                  {primaryCta.label}
                </TrackedLink>
              </Button>
              {secondaryCta && (
                <Button asChild variant="outline" size="lg">
                  <TrackedLink
                    href={secondaryCta.href}
                    event={{
                      event: "cta_click",
                      cta_label: secondaryCta.label,
                      cta_location: "cta_banner",
                      destination: secondaryCta.href,
                    }}
                  >
                    {secondaryCta.label}
                  </TrackedLink>
                </Button>
              )}
            </div>
          </div>
        </div>
      </FadeRise>
    </section>
  )
}
