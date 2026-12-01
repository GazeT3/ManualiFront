"use client"

import { useSyncExternalStore } from "react"
import {
  addOrder,
  getOrdersServerSnapshot,
  getOrdersSnapshot,
  setOrderStatus,
  subscribeOrders,
} from "@/lib/orders-store"

const subscribeNoop = () => () => {}

export function useOrders() {
  const orders = useSyncExternalStore(
    subscribeOrders,
    getOrdersSnapshot,
    getOrdersServerSnapshot,
  )
  // false no servidor e na hidratação: evita mostrar "vazio" antes de ler o storage
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  )

  return { orders, hydrated, addOrder, setOrderStatus }
}
