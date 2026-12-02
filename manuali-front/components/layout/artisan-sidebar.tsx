"use client"

import * as React from "react"
import { NavMain } from "@/components/nav-main"
import { DashboardSidebarFrame } from "@/components/layout/dashboard-sidebar-frame"
import {
  LayoutDashboardIcon,
  Package,
  ShoppingBag,
  UserRound,
} from "lucide-react"

const data = {
  navMain: [
    { title: "Dashboard", url: "/artesao", icon: <LayoutDashboardIcon /> },
    { title: "Produtos", url: "/artesao/produtos", icon: <Package /> },
    { title: "Pedidos", url: "/artesao/pedidos", icon: <ShoppingBag /> },
    { title: "Minha loja", url: "/artesao/loja", icon: <UserRound /> },
  ],
}
export function ArtisanSidebar({
  ...props
}: React.ComponentProps<typeof DashboardSidebarFrame>) {
  return (
    <DashboardSidebarFrame {...props}>
      <NavMain items={data.navMain} showQuickActions={false} />
    </DashboardSidebarFrame>
  )
}
