import { QueryProvider } from "@/components/providers/query-provider"

export default function WritingLayout({ children }: { children: React.ReactNode }) {
  return <QueryProvider>{children}</QueryProvider>
}
