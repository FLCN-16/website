/**
 * CTA banner copy driven by the CMS availability flag. When the owner is not
 * available the banner must not claim availability — the heading falls back
 * to a neutral invitation.
 */
export function ctaBannerCopy(available: boolean): {
  eyebrow: string
  heading: string
} {
  return available
    ? { eyebrow: "Let's work together", heading: "Open to new opportunities" }
    : { eyebrow: "Get in touch", heading: "Let's work together" }
}
