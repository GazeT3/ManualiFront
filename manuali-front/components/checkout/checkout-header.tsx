"use client"

import Link from "next/link"
import { Logo } from "@/components/shared/logo"
import { CartMenu } from "@/components/layout/cart-menu"

export function CheckoutHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-card">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-8">
        <Link href="/" className="flex shrink-0 items-center">
          <Logo className="flex-none" />
        </Link>
        <CartMenu />
      </div>
    </header>
  )
}
