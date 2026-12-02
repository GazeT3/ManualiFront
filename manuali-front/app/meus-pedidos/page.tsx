import type { Metadata } from "next"
import { OrdersList } from "@/components/orders/orders-list"

export const metadata: Metadata = { title: "Minhas compras | Manuali" }

export default function MinhasComprasPage() {
  return <OrdersList />
}
