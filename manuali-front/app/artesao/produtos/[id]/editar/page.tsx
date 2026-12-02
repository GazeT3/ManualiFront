"use client"

import { Suspense } from "react"
import { useParams } from "next/navigation"
import { ArtisanProductForm } from "@/components/artisan/artisan-product-form"

function EditProductPage() {
  const { id } = useParams<{ id: string }>()
  return <ArtisanProductForm productId={id} />
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-6 text-sm text-muted-foreground">
          Carregando edição do produto...
        </p>
      }
    >
      <EditProductPage />
    </Suspense>
  )
}
