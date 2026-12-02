import type { Order, OrderStatus } from "@/types/order"

/**
 * Armazenamento local dos pedidos (localStorage), exposto como store externo
 * para uso com useSyncExternalStore.
 * TODO: substituir pelo service da API de pedidos quando ela for integrada.
 */
const STORAGE_KEY = "manuali:orders"
const EMPTY: Order[] = []

const listeners = new Set<() => void>()
let cache: { raw: string | null; value: Order[] } = { raw: null, value: EMPTY }

function readRaw() {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function getOrdersSnapshot(): Order[] {
  const raw = readRaw()
  if (raw === cache.raw) return cache.value

  let value = EMPTY
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) value = parsed as Order[]
    } catch {
      value = EMPTY
    }
  }
  cache = { raw, value }
  return value
}

export const getOrdersServerSnapshot = () => EMPTY

function write(orders: Order[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders))
  } catch {
    // armazenamento indisponível: o pedido só vale para esta sessão
  }
  listeners.forEach((listener) => listener())
}

export function subscribeOrders(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

export function addOrder(order: Order) {
  write([order, ...getOrdersSnapshot()])
}

export function setOrderStatus(id: string, status: OrderStatus) {
  write(
    getOrdersSnapshot().map((order) =>
      order.id === id ? { ...order, status } : order,
    ),
  )
}
