"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import type {
  CheckoutContextValue,
  DeliveryAddress,
  PaymentMethod,
  PlacedOrder,
} from "@/types/checkout"

const CheckoutContext = createContext<CheckoutContextValue | null>(null)

/**
 * Guarda as escolhas do checkout entre as rotas (/checkout/*).
 * Fica no layout, então o estado é preservado na navegação entre as etapas.
 */
export function CheckoutProvider({ children }: { children: ReactNode }) {
  const [payment, setPayment] = useState<PaymentMethod>("pix")
  const [address, setAddress] = useState<DeliveryAddress | null>(null)
  const [order, setOrder] = useState<PlacedOrder | null>(null)

  return (
    <CheckoutContext.Provider
      value={{ payment, setPayment, address, setAddress, order, setOrder }}
    >
      {children}
    </CheckoutContext.Provider>
  )
}

export function useCheckout() {
  const context = useContext(CheckoutContext)

  if (!context) {
    throw new Error("useCheckout must be used within CheckoutProvider")
  }

  return context
}
