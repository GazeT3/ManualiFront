import type { Metadata } from "next"
import { OrderConfirmation } from "@/components/checkout/order-confirmation"

export const metadata: Metadata = { title: "Pedido realizado | Manuali" }

export default function Page() {
  return <OrderConfirmation />
}
