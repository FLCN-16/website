import Link from "next/link"

import { FadeRise } from "@/components/anim/fade-rise"
import { Certifications } from "@/components/sections/certifications"
import { CtaBanner } from "@/components/sections/cta-banner"
import { Education } from "@/components/sections/education"
import { Hero } from "@/components/sections/hero"
import { Journey } from "@/components/sections/journey"
import { Philosophy } from "@/components/sections/philosophy"
import { ProjectsGrid } from "@/components/sections/projects-grid"
import { SelectedWork } from "@/components/sections/selected-work"
import { SectionTracker } from "@/components/site/section-tracker"
import { JsonLd } from "@/components/structured-data/json-ld"
import { PostRow } from "@/components/writing/post-row"
import { ctaBannerCopy } from "@/lib/availability"
import {
  getCachedCertifications,
  getCachedEducation,
  getCachedPosts,
  getCachedProjects,
  getCachedSiteSettings,
  getCachedTimeline,
  getCachedWorkEntries,
} from "@/lib/data"
import { createMetadata } from "@/lib/metadata"
import { buildIdentity } from "@/lib/site-identity"
import { graph, personNode, profilePageNode, webPageNode } from "@/lib/structured-data"

export const revalidate = false

export async function generateMetadata() {
  const settings = await getCachedSiteSettings()
  const identity = buildIdentity(settings)
  return createMetadata({
    title: `${identity.name} — ${identity.role}`,
    description: identity.description,
    path: "/",
    absolute: true,
    identity,
  })
}

async function getHomepageData() {
  const [workResult, projectsResult, timelineResult, educationResult, certificationsResult, settingsResult, postsResult] =
    await Promise.allSettled([
      getCachedWorkEntries(),
      getCachedProjects(),
      getCachedTimeline(),
      getCachedEducation(),
      getCachedCertifications(),
      getCachedSiteSettings(),
      getCachedPosts(),
    ])

  return {
    workEntries: workResult.status === "fulfilled" ? workResult.value : [],
    allProjects: projectsResult.status === "fulfilled" ? projectsResult.value : [],
    timelineItems: timelineResult.status === "fulfilled" ? timelineResult.value : [],
    educationItems: educationResult.status === "fulfilled" ? educationResult.value : [],
    certificationItems: certificationsResult.status === "fulfilled" ? certificationsResult.value : [],
    recentPosts: postsResult.status === "fulfilled" ? postsResult.value.slice(0, 3) : [],
    cmsSettings: settingsResult.status === "fulfilled" ? settingsResult.value : null,
  }
}

export default async function Home() {
  const { workEntries, allProjects, timelineItems, educationItems, certificationItems, recentPosts, cmsSettings } = await getHomepageData()
  const identity = buildIdentity(cmsSettings)

  // The Featured projects section shows every project in the CMS collection —
  // no featured-flag requirement and no Selected Work overlap exclusion. The
  // user reported the filtered section as "removed" (it collapsed to a
  // one-card static grid), so the swiper now renders the projects themselves.
  // It is hidden only when the collection is genuinely empty.
  const homepageProjects = allProjects

  return (
    <>
      <JsonLd
        data={graph([
          personNode(identity, {
            currentJob: timelineItems[0] ?? null,
            latestEducation: educationItems[0] ?? null,
            credentials: certificationItems,
          }),
          profilePageNode(identity),
          webPageNode(identity, {
            path: "/",
            name: `${identity.name} — ${identity.role}`,
            description: identity.description,
          }),
        ])}
      />
      <SectionTracker
        sections={[
          "hero",
          "journey",
          "philosophy",
          "selected-work",
          "projects",
          "latest-writing",
          "education",
          "certifications",
          "cta-banner",
        ]}
        page="/"
      />
      <Hero
        eyebrow={cmsSettings?.eyebrow ?? ""}
        headline={cmsSettings?.headline ?? ""}
        subheadline={cmsSettings?.subheadline ?? ""}
        status={
          cmsSettings?.availability
            ? {
                available: cmsSettings.availability.available ?? false,
                label: cmsSettings.availability.label ?? "",
              }
            : { available: false, label: "" }
        }
        stats={cmsSettings?.stats ?? []}
        primaryCta={{ label: "View My Work", href: "/work" }}
        secondaryCta={{ label: "Get In Touch", href: "/contact" }}
      />
      <Journey items={timelineItems} />
      {cmsSettings?.philosophy && cmsSettings.philosophy.length > 0 && (
        <Philosophy eyebrow="Engineering Philosophy" heading="How I think about building software" pillars={cmsSettings.philosophy} />
      )}
      <SelectedWork projects={workEntries.slice(0, 3)} showViewAll />
      {homepageProjects.length > 0 && <ProjectsGrid projects={homepageProjects} showViewAll carousel />}
      {recentPosts.length > 0 && (
        <section id="latest-writing" className="py-16 md:py-20 lg:py-24">
          <FadeRise>
            <div className="mb-10 md:mb-14">
              <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground mb-2">Writing</p>
              <h2 className="text-3xl font-semibold tracking-tight">Recent essays</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {recentPosts.map((post) => (
                <PostRow key={post.id} post={post} />
              ))}
            </div>
            <div className="mt-12 flex justify-start">
              <Link
                href="/writing"
                className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                View All Writing
                <span className="transition-transform group-hover:translate-x-0.5">→</span>
              </Link>
            </div>
          </FadeRise>
        </section>
      )}
      <Education items={educationItems} />
      <Certifications items={certificationItems} />
      <CtaBanner
        {...ctaBannerCopy(cmsSettings?.availability?.available ?? false)}
        body="I'm selectively exploring senior full-stack and tech-lead roles at product companies. If you're building something ambitious and care about craft, let's talk."
        primaryCta={{ label: "Get In Touch", href: "/contact" }}
        secondaryCta={{ label: "View My Stack", href: "/stack" }}
      />
    </>
  )
}
