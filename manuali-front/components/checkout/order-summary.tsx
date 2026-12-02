"use client"

import type { ReactNode } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useCart } from "@/components/cart/cart-context"
import { formatBRL } from "@/lib/format"

interface OrderSummaryProps {
  /** Linha "Pagamento" exibida acima do total (etapa de endereço) */
  paymentLabel?: string
  /** Botão de ação e observações do rodapé do card */
  children?: ReactNode
}

export function OrderSummary({ paymentLabel, children }: OrderSummaryProps) {
  const { items } = useCart()
  const total = items.reduce((acc, item) => acc + item.price * item.quantity, 0)

  return (
    <Card className="lg:sticky lg:top-24">
      <CardHeader>
        <CardTitle className="font-display text-lg font-semibold">
          Resumo do pedido
        </CardTitle>
      </CardHeader>

      <CardContent className="gap-4">
        <ul className="flex flex-col gap-4">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3">
              <div
                aria-hidden
                className="size-14 shrink-0 rounded-md bg-muted"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-snug">{item.name}</p>
                <p className="text-xs text-muted-foreground">Qtd. {item.quantity}</p>
              </div>
              <span className="shrink-0 text-sm font-medium tabular-nums">
                {formatBRL(item.price * item.quantity)}
              </span>
            </li>
          ))}
        </ul>

        {paymentLabel && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Pagamento</span>
            <span className="font-medium">{paymentLabel}</span>
          </div>
        )}

        <Separator />

        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold">Total</span>
          <span className="font-display text-2xl font-bold tabular-nums text-primary">
            {formatBRL(total)}
          </span>
        </div>

        {children}
      </CardContent>
    </Card>
  )
}
