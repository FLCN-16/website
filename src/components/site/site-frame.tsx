import { Rail } from "@/components/site/rail";
import { MobileHeader } from "@/components/site/mobile-header";
import { Footer } from "@/components/site/footer";

export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Rail />
      <div className="flex flex-col flex-1 min-w-0 lg:ml-[240px]">
        <MobileHeader />
        {/* Capped, centered content column — gutters grow on very wide screens,
            the measure and grids hold */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 md:px-12 md:py-16">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  )
}
