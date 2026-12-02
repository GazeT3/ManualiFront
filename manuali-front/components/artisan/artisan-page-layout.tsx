"use client"

import type { CSSProperties, ReactNode } from "react"
import { ArtisanSidebar } from "@/components/layout/artisan-sidebar"
import { SiteHeader } from "@/components/site-header"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"

const sidebarStyle = {
  "--sidebar-width": "calc(var(--spacing) * 72)",
  "--header-height": "calc(var(--spacing) * 12)",
} as CSSProperties

export interface ArtisanSidebarUser {
  name: string
  email: string
}

export function ArtisanPageLayout({
  title,
  user,
  children,
}: {
  title: string
  user?: ArtisanSidebarUser
  children: ReactNode
}) {
  return (
    <SidebarProvider style={sidebarStyle}>
      <ArtisanSidebar variant="inset" user={user} />
      <SidebarInset>
        <SiteHeader title={title} />
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-4 py-6 sm:px-6 md:gap-9 md:py-9">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
