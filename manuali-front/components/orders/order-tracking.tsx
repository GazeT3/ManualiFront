import { cn } from "@/lib/utils"
import { orderStatuses, orderStatusLabels } from "@/lib/constants/order"
import type { OrderStatus, OrderTrackingStatus } from "@/types/order"

/**
 * Acompanhamento do pedido.
 * Desktop: barras horizontais. Mobile: lista vertical com marcadores.
 */
export function OrderTracking({ status }: { status: OrderStatus }) {
  const currentIndex = orderStatuses.indexOf(status as OrderTrackingStatus) // -1 quando cancelado

  return (
    <ol className="grid gap-3 sm:grid-cols-5 sm:gap-2">
      {orderStatuses.map((step, index) => {
        const reached = index <= currentIndex
        const current = index === currentIndex

        return (
          <li
            key={step}
            aria-current={current ? "step" : undefined}
            className="flex items-center gap-2.5 sm:flex-col sm:items-stretch sm:gap-2"
          >
            <span
              aria-hidden
              className={cn(
                "size-2.5 shrink-0 rounded-full sm:hidden",
                reached ? "bg-primary" : "bg-muted"
              )}
            />
            <span
              aria-hidden
              className={cn(
                "hidden h-1 rounded-full sm:block",
                reached ? "bg-primary" : "bg-muted"
              )}
            />
            <span
              className={cn(
                "text-sm",
                current ? "font-semibold text-foreground" : "text-muted-foreground"
              )}
            >
              {orderStatusLabels[step]}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
