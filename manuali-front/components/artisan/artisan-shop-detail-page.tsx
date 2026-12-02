"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, CircleAlert, Store } from "lucide-react"
import { ProductCard } from "@/components/product/product-card"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  getPublicArtisanStore,
  type ArtisanStorefront,
} from "@/services/artisanStorefrontService"

type PageState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; store: ArtisanStorefront | null }

function getStoreLabel(artisanId: string) {
  return `Artesão #${artisanId.slice(0, 8)}`
}

export function ArtisanShopDetailPage({ artisanId }: { artisanId: string }) {
  const [page, setPage] = useState<PageState>({ status: "loading" })
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let active = true

    getPublicArtisanStore(artisanId)
      .then((store) => {
        if (active) setPage({ status: "ready", store })
      })
      .catch((error: unknown) => {
        console.error("Erro ao carregar loja do artesão:", error)
        if (active) setPage({ status: "error" })
      })

    return () => {
      active = false
    }
  }, [artisanId, retryCount])

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6">
      <Button
        variant="ghost"
        nativeButton={false}
        render={<Link href="/lojas" />}
        className="-ml-3"
      >
        <ArrowLeft aria-hidden />
        Todas as lojas
      </Button>

      {page.status === "loading" ? (
        <p role="status" className="py-12 text-center text-sm text-muted-foreground">
          Carregando loja...
        </p>
      ) : page.status === "error" ? (
        <Card className="flex flex-col items-center gap-4 p-8 text-center">
          <CircleAlert className="size-8 text-destructive" aria-hidden />
          <div className="grid gap-1">
            <h1 className="font-semibold">Não foi possível carregar esta loja</h1>
            <p className="text-sm text-muted-foreground">
              Tente novamente em alguns instantes.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setPage({ status: "loading" })
              setRetryCount((count) => count + 1)
            }}
          >
            Tentar novamente
          </Button>
        </Card>
      ) : !page.store ? (
        <Card className="flex flex-col items-center gap-4 p-8 text-center">
          <Store className="size-8 text-muted-foreground" aria-hidden />
          <div className="grid gap-1">
            <h1 className="font-semibold">Esta loja não tem produtos disponíveis</h1>
            <p className="text-sm text-muted-foreground">
              Os produtos pausados ou sem publicação não aparecem na vitrine.
            </p>
          </div>
        </Card>
      ) : (
        <>
          <header className="space-y-2">
            <p className="text-sm text-muted-foreground">Loja de artesão</p>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-5xl">
              {getStoreLabel(page.store.artisanId)}
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              {page.store.products.length}{" "}
              {page.store.products.length === 1
                ? "produto disponível"
                : "produtos disponíveis"}{" "}
              neste ateliê.
            </p>
          </header>

          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold tracking-tight">
              Produtos da loja
            </h2>
            <div className="grid grid-cols-2 gap-5 xl:grid-cols-3">
              {page.store.products.map((product) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  nome={product.nome}
                  descricao={product.descricao}
                  preco={product.preco}
                  fotos={product.fotos}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  )
}
