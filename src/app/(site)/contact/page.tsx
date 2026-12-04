import { ContactFormSection } from "@/components/sections/contact-form-section"
import { getCachedSiteSettings } from "@/lib/data"
import { createMetadata } from "@/lib/metadata"
import { buildIdentity } from "@/lib/site-identity"

export const dynamic = "force-static"

export async function generateMetadata() {
  const settings = await getCachedSiteSettings()
  const identity = buildIdentity(settings)
  return createMetadata({
    title: "Contact",
    description: `Get in touch with ${identity.name} — ${identity.role} — for project enquiries, collaborations, and opportunities.`,
    path: "/contact",
    identity,
  })
}

export default function ContactPage() {
  return <ContactFormSection />
}
