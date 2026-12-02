import type { ReactNode } from "react"
import { Footer } from "@/components/layout/footer"
import { VisitantHeader } from "@/components/layout/header"

export function StorefrontShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <VisitantHeader />
      {children}
      <Footer />
    </div>
  )
}
