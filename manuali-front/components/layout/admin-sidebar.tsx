"use client"

import * as React from "react"
import { NavMain } from "@/components/nav-main"
import { DashboardSidebarFrame } from "@/components/layout/dashboard-sidebar-frame"
import {
  BarChart3,
  Handshake,
  LayoutDashboard,
  Package,
  ShoppingBag,
  UsersRound,
} from "lucide-react"

const items = [
  { title: "Início", url: "#inicio", icon: <LayoutDashboard /> },
  { title: "Vendas", url: "#vendas", icon: <ShoppingBag /> },
  { title: "Produtos", url: "#produtos", icon: <Package /> },
  { title: "Usuários", url: "#usuarios", icon: <UsersRound /> },
  { title: "Artesãos", url: "#artesaos", icon: <Handshake /> },
  { title: "Relatórios", url: "#relatorios", icon: <BarChart3 /> },
]

export function AdminSidebar({
  ...props
}: React.ComponentProps<typeof DashboardSidebarFrame>) {
  return (
    <DashboardSidebarFrame
      {...props}
      user={{ name: "Admin", email: "Administrador" }}
    >
      <NavMain items={items} showQuickActions={false} />
    </DashboardSidebarFrame>
  )
}
