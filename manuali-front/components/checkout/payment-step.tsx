"use client"

import Link from "next/link"
import { ArrowLeft, Barcode, CreditCard, Diamond } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useCart } from "@/components/cart/cart-context"
import { useCheckout } from "@/components/checkout/checkout-context"
import { CheckoutSteps } from "@/components/checkout/checkout-steps"
import { EmptyCheckout } from "@/components/checkout/empty-checkout"
import { OrderSummary } from "@/components/checkout/order-summary"
import type { PaymentMethod, PaymentOption } from "@/types/checkout"

const options: PaymentOption[] = [
  {
    value: "pix",
    label: "Pix",
    description: "Pague com o QR Code do seu banco",
    icon: Diamond,
  },
  {
    value: "cartao",
    label: "Cartão de crédito",
    description: "Pague com o seu cartão",
    icon: CreditCard,
  },
  {
    value: "boleto",
    label: "Boleto",
    description: "Pague em qualquer banco ou lotérica",
    icon: Barcode,
  },
]

export function PaymentStep() {
  const { items } = useCart()
  const { payment, setPayment } = useCheckout()

  if (items.length === 0) return <EmptyCheckout />

  return (
    <div className="grid gap-6">
      <CheckoutSteps current={2} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        <section className="grid gap-5">
          <div className="grid gap-1">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
              Forma de pagamento
            </h1>
            <p className="text-sm text-muted-foreground">
              Escolha como você prefere pagar.
            </p>
          </div>

          <RadioGroup
            value={payment}
            onValueChange={(value) => setPayment(value as PaymentMethod)}
            aria-label="Forma de pagamento"
          >
            {options.map(({ value, label, description, icon: Icon }) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-3 rounded-lg border bg-card px-4 py-3.5 transition-colors has-[[data-checked]]:border-primary has-[[data-checked]]:ring-1 has-[[data-checked]]:ring-primary"
              >
                <RadioGroupItem value={value} />
                <Icon className="size-5 shrink-0 text-muted-foreground" />
                <span className="grid gap-0.5">
                  <span className="text-sm font-semibold leading-none">{label}</span>
                  <span className="text-xs text-muted-foreground">{description}</span>
                </span>
              </label>
            ))}
          </RadioGroup>

          <Alert className="border-primary/20 bg-primary/10 text-primary">
            <AlertDescription>
              Pagamento simulado: nenhuma cobrança real é feita.
            </AlertDescription>
          </Alert>

          <Button
            variant="link"
            className="h-auto w-fit p-0 text-muted-foreground hover:text-foreground"
            render={<Link href="/acervo" />}
            nativeButton={false}
          >
            <ArrowLeft />
            Voltar ao carrinho
          </Button>
        </section>

        <OrderSummary>
          <Button
            size="lg"
            className="w-full"
            render={<Link href="/checkout/endereco" />}
            nativeButton={false}
          >
            Continuar para o endereço
          </Button>
          <p className="text-xs text-muted-foreground">
            Você informa o endereço de entrega no próximo passo.
          </p>
        </OrderSummary>
      </div>
    </div>
  )
}
