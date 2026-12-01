import type { DeliveryAddress, PaymentMethod } from "@/types/checkout"

export type OrderTrackingStatus =
  | "pendente"
  | "aprovado"
  | "preparado"
  | "enviado"
  | "entregue"

export type OrderStatus = OrderTrackingStatus | "cancelado"

export interface OrderItem {
  id: string
  name: string
  price: number
  quantity: number
}

export interface Order {
  id: string
  createdAt: string // ISO
  status: OrderStatus
  payment: PaymentMethod
  address: DeliveryAddress
  items: OrderItem[]
  total: number
}
