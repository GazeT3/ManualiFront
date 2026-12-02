import type { OrderStatus, OrderTrackingStatus } from "@/types/order"

/** Etapas do acompanhamento, na ordem em que acontecem */
export const orderStatuses: readonly OrderTrackingStatus[] = [
  "pendente",
  "aprovado",
  "preparado",
  "enviado",
  "entregue",
]

export const orderStatusLabels: Record<OrderStatus, string> = {
  pendente: "Pendente",
  aprovado: "Aprovado",
  preparado: "Preparado",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
}
