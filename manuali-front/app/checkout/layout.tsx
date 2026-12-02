import type { Metadata } from "next"
import { CheckoutProvider } from "@/components/checkout/checkout-context"
import { CheckoutHeader } from "@/components/checkout/checkout-header"

export const metadata: Metadata = { title: "Finalizar pedido | Manuali" }

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <CheckoutHeader />
      <CheckoutProvider>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-10">
          {children}
        </main>
      </CheckoutProvider>
    </div>
  )
}
