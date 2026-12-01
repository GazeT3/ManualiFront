import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { orderStatusLabels } from "@/lib/constants/order"
import type { OrderStatus } from "@/types/order"

const styles: Record<OrderStatus, string> = {
  pendente: "bg-primary/10 text-primary",
  aprovado: "bg-secondary text-secondary-foreground",
  preparado: "bg-secondary text-secondary-foreground",
  enviado: "bg-secondary text-secondary-foreground",
  entregue: "bg-primary text-primary-foreground",
  cancelado: "bg-destructive/10 text-destructive",
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge className={cn("font-semibold", styles[status])}>{orderStatusLabels[status]}</Badge>
}
