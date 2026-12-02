import { StorefrontShell } from "@/components/layout/storefront-shell"

export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return (
    <StorefrontShell>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-10">
        {children}
      </main>
    </StorefrontShell>
  )
}
