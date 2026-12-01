import type { Metadata } from "next"
import { Suspense } from "react"
import { OrderDetail } from "@/components/orders/order-detail"

export const metadata: Metadata = { title: "Pedido | Manuali" }

export default function PedidoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm text-muted-foreground">
          Carregando pedido...
        </p>
      }
    >
      <PedidoRoute params={params} />
    </Suspense>
  )
}

async function PedidoRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <OrderDetail id={id} />
}
