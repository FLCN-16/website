import type { Metadata } from "next"
import { unstable_cache } from "next/cache"
import { Inter, JetBrains_Mono } from "next/font/google"
import { draftMode } from "next/headers"
import { redirect } from "next/navigation"

import { GoogleTagManager } from "@next/third-parties/google"
import config from "@payload-config"
import type { Form } from "@payloadcms/plugin-form-builder/types"
import NextTopLoader from "nextjs-toploader"
import { getPayload } from "payload"

import { SiteIdentityProvider } from "@/components/providers/site-identity-provider"
import { ThemeProvider } from "@/components/providers/theme-provider"
import { ClientOverlays } from "@/components/site/client-overlays"
import { CookieConsent } from "@/components/site/cookie-consent"
import { SiteFrame } from "@/components/site/site-frame"
import { JsonLd } from "@/components/structured-data/json-ld"
import { Toaster } from "@/components/ui/sonner"
import { CONSENT_KEY } from "@/lib/consent"
import { CONSENT_REQUIRED_COUNTRIES } from "@/lib/consent-regions"
import { getCachedSiteSettings } from "@/lib/data"
import { serializeJsonForInlineScript } from "@/lib/serialize-inline-script"
import { buildIdentity } from "@/lib/site-identity"
import { graph, organizationNode, personRef, websiteNode } from "@/lib/structured-data"

import "../globals.css"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
})

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedSiteSettings()
  const id = buildIdentity(settings)
  return {
    metadataBase: new URL(id.url),
    title: {
      default: `${id.name} — ${id.role}`,
      template: `%s — ${id.name}`,
    },
    description: id.description,
    authors: [{ name: id.name, url: id.url }],
    creator: id.name,
    alternates: {
      types: {
        "application/rss+xml": `${id.url}/feed.xml`,
      },
    },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: id.name,
      title: `${id.name} — ${id.role}`,
      description: id.description,
    },
    twitter: {
      card: "summary_large_image",
      creator: `@${id.handle}`,
      title: `${id.name} — ${id.role}`,
      description: id.description,
    },
    robots: { index: true, follow: true },
  }
}

const getCachedTalentForm = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const result = await payload.find({
      collection: "forms",
      where: { slug: { equals: "talent-inquiry" } },
      limit: 1,
      depth: 0,
      // `emails` holds recipient config and this document is sent to the browser.
      select: { emails: false },
    })
    return (result.docs[0] as unknown as Form) ?? null
  },
  ["talent-form-v2"],
  { tags: ["talent-form"], revalidate: false },
)

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, talentForm] = await Promise.all([getCachedSiteSettings().catch(() => null), getCachedTalentForm().catch(() => null)])

  // Checked here, not in the proxy: this is cached, a proxy check costs a function call per request.
  if (settings?.maintenanceMode?.enabled && !(await draftMode()).isEnabled) redirect("/maintenance")

  const identity = buildIdentity(settings)

  const mediaCdnHost = process.env.NEXT_PUBLIC_MEDIA_URL ?? "https://media.thefalcon.dev"

  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        {/* Preconnect to Cloudflare R2 media CDN — shaves RTT from every image request */}
        <link rel="preconnect" href={mediaCdnHost} />
        <link rel="dns-prefetch" href={mediaCdnHost} />
      </head>
      {process.env.NEXT_PUBLIC_GTM_ID && <GoogleTagManager gtmId={process.env.NEXT_PUBLIC_GTM_ID} />}
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {/* Consent Mode v2 defaults must be set before GTM loads. A plain inline
            script as the first child of <body> runs during HTML parse — long before
            GTM, which @next/third-parties injects after hydration. (next/script
            beforeInteractive renders an invalid <script> child of <html> here.)

            Hybrid approach:
            1. Region-scoped default: deny all non-necessary in EEA/UK/CH. Google
               resolves the visitor's country server-side — no cookie needed for tags.
            2. Global default: opt-out model (grant analytics+functional outside EEA).
            3. Returning user: read stored v2 choice (migrate from v1 if absent) and
               emit a consent update so tags reflect the user's prior decision. */}
        {process.env.NEXT_PUBLIC_GTM_ID && (
          <script
            id="gtag-consent-default"
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
(function () {
  // 1. Deny all non-necessary signals in consent-required regions
  gtag('consent', 'default', {
    region: ${serializeJsonForInlineScript(CONSENT_REQUIRED_COUNTRIES)},
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'denied',
    personalization_storage: 'denied',
    security_storage: 'granted',
    wait_for_update: 500
  });
  // 2. Opt-out model everywhere else (analytics + functional granted; ads denied)
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
    functionality_storage: 'granted',
    personalization_storage: 'granted',
    security_storage: 'granted'
  });
  // 3. Apply any stored choice for returning users (v2 schema; migrate v1 if absent)
  try {
    var raw = localStorage.getItem(${serializeJsonForInlineScript(CONSENT_KEY)});
    if (!raw) {
      var legacyRaw = localStorage.getItem('flcn-consent-v1');
      if (legacyRaw) {
        var legacy = JSON.parse(legacyRaw);
        if (typeof legacy.analytics === 'boolean') {
          raw = JSON.stringify({
            functional: false,
            analytics: legacy.analytics,
            marketing: false,
            timestamp: legacy.timestamp || ''
          });
        }
      }
    }
    if (raw) {
      var s = JSON.parse(raw);
      if (typeof s.analytics === 'boolean') {
        gtag('consent', 'update', {
          ad_storage:              s.marketing  ? 'granted' : 'denied',
          ad_user_data:            s.marketing  ? 'granted' : 'denied',
          ad_personalization:      s.marketing  ? 'granted' : 'denied',
          analytics_storage:       s.analytics  ? 'granted' : 'denied',
          functionality_storage:   s.functional ? 'granted' : 'denied',
          personalization_storage: s.functional ? 'granted' : 'denied',
          security_storage:        'granted'
        });
      }
    }
  } catch (e) {}
})();`,
            }}
          />
        )}
        <JsonLd data={graph([organizationNode(identity), websiteNode(identity), personRef(identity)])} />
        <NextTopLoader color="var(--primary)" height={3} showSpinner={false} />
        <SiteIdentityProvider identity={identity}>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
            <ClientOverlays form={talentForm} />
            <SiteFrame>{children}</SiteFrame>
            <Toaster position="bottom-right" />
            <CookieConsent />
          </ThemeProvider>
        </SiteIdentityProvider>
      </body>
    </html>
  )
}
