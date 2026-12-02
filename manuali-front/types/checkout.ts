import type { ComponentType } from "react"

export type PaymentMethod = "pix" | "cartao" | "boleto"

export interface PaymentOption {
  value: PaymentMethod
  label: string
  description: string
  icon: ComponentType<{ className?: string }>
}

export interface DeliveryAddress {
  cep: string
  endereco: string
  complemento?: string
  bairro: string
  cidade: string
  uf: string
}

export interface PlacedOrder {
  id: string
  total: number
}

export interface CheckoutContextValue {
  payment: PaymentMethod
  setPayment: (method: PaymentMethod) => void
  address: DeliveryAddress | null
  setAddress: (address: DeliveryAddress) => void
  order: PlacedOrder | null
  setOrder: (order: PlacedOrder) => void
}
