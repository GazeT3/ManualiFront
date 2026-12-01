import { Footer } from "@/components/layout/footer"
import { VisitantHeader } from "@/components/layout/header"

export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <VisitantHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-10">
        {children}
      </main>
      <Footer />
    </div>
  )
}
