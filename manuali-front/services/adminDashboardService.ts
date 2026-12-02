import api from "@/services/api"

const apiOrigin = new URL(
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1",
).origin

type GeneralMetricsResponse = {
  totalVendas: number
  totalPedidos: number
  totalUsuarios: number
  "totalArtesãos": number
  produtosAtivos: number
}

type SalesMetricsResponse = {
  pedidosEntregues: number
  pedidosPendentes: number
}

export interface AdminDashboardMetrics {
  totalSales: number
  totalOrders: number
  consumers: number
  artisans: number
  activeProducts: number
  completedOrders: number
  unfinishedOrders: number
}

export async function getAdminDashboardMetrics(): Promise<AdminDashboardMetrics> {
  const [generalResponse, salesResponse] = await Promise.all([
    api.get<GeneralMetricsResponse>(`${apiOrigin}/api/admin/metricas/geral`),
    api.get<SalesMetricsResponse>(`${apiOrigin}/api/admin/metricas/vendas`),
  ])

  const metrics = {
    totalSales: generalResponse.data.totalVendas,
    totalOrders: generalResponse.data.totalPedidos,
    consumers: generalResponse.data.totalUsuarios,
    artisans: generalResponse.data["totalArtesãos"],
    activeProducts: generalResponse.data.produtosAtivos,
    completedOrders: salesResponse.data.pedidosEntregues,
    unfinishedOrders: salesResponse.data.pedidosPendentes,
  }

  if (!Object.values(metrics).every(Number.isFinite)) {
    throw new Error("A API retornou métricas administrativas inválidas.")
  }

  return metrics
}
