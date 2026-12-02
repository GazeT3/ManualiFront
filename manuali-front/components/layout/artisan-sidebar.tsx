"use client"

import * as React from "react"
import { NavMain } from "@/components/nav-main"
import { DashboardSidebarFrame } from "@/components/layout/dashboard-sidebar-frame"
import {
  Boxes,
  LayoutDashboardIcon,
  Package,
  ShoppingBag,
} from "lucide-react"

const data = {
  navMain: [
    { title: "Dashboard", url: "#", icon: <LayoutDashboardIcon /> },
    { title: "Meus Produtos", url: "#", icon: <Package /> },
    { title: "Estoque", url: "#", icon: <Boxes /> },
    { title: "Pedidos", url: "#", icon: <ShoppingBag /> },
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
