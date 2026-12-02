"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useCart } from "@/components/cart/cart-context"
import { useCheckout } from "@/components/checkout/checkout-context"
import { CheckoutSteps } from "@/components/checkout/checkout-steps"

export function OrderConfirmation() {
  const router = useRouter()
  const { clearCart } = useCart()
  const { order } = useCheckout()

  useEffect(() => {
    if (!order) {
      // Acesso direto (ou refresh) sem pedido em memória
      router.replace("/checkout/pagamento")
      return
    }
    clearCart()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, router])

  if (!order) return null

  return (
    <div className="grid gap-10">
      <CheckoutSteps current={4} />

      <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-6 py-6 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <Check className="size-8" aria-hidden />
        </span>

        <div className="grid gap-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
            Pedido realizado!
          </h1>
          <p className="text-sm text-muted-foreground">
            Recebemos o seu pedido #{order.id}.
          </p>
        </div>

        <div className="grid w-full gap-2">
          <Button
            size="lg"
            className="w-full"
            render={<Link href={`/meus-pedidos/${order.id}`} />}
            nativeButton={false}
          >
            Ver detalhes do pedido
          </Button>
          <Button
            variant="ghost"
            size="lg"
            className="w-full text-muted-foreground"
            render={<Link href="/acervo" />}
            nativeButton={false}
          >
            Continuar comprando
          </Button>
        </div>
      </div>
    </div>
  )
}
