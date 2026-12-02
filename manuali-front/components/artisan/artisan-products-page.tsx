"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import axios from "axios"
import { CircleAlert, PackagePlus, Search } from "lucide-react"
import { ArtisanPageLayout } from "@/components/artisan/artisan-page-layout"
import { ProductImage } from "@/components/product/product-image"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { getArtisanProfile } from "@/services/artisanDashboardService"
import { getProductsByArtisan } from "@/services/productsService"
import type { ProductApiData } from "@/types/product"

type ProductFilter = "todos" | "ativos" | "pausados"

type PageState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready"
      profile: Awaited<ReturnType<typeof getArtisanProfile>>
      products: ProductApiData[]
    }

const filters: { id: ProductFilter; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "ativos", label: "Ativos" },
  { id: "pausados", label: "Pausados" },
]

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ erro?: string }>(error)) {
    if (error.response?.status === 401) {
      return "Sua sessão expirou. Entre novamente para acessar seus produtos."
    }
    return error.response?.data?.erro ?? "Não foi possível carregar seus produtos."
  }
  return error instanceof Error
    ? error.message
    : "Não foi possível carregar seus produtos."
}

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  })
}

function ProductCard({ product }: { product: ProductApiData }) {
  const editHref = `/artesao/produtos/${encodeURIComponent(product.id)}/editar`

  return (
    <Card className="gap-0 overflow-hidden p-0 shadow-sm">
      <ProductImage
        src={product.fotos[0]}
        alt={product.nome}
        className="aspect-[4/3] w-full"
      />
      <div className="grid gap-3 p-3">
        <div className="grid min-w-0 gap-1">
          <h2 className="truncate text-sm font-semibold">{product.nome}</h2>
          <p className="truncate text-xs text-muted-foreground">
            {product.categoria || "Sem categoria"}
          </p>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-sm font-bold text-primary">
            {formatCurrency(product.preco)}
          </span>
          <Badge
            className={
              product.ativo
                ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
                : "bg-muted text-muted-foreground hover:bg-muted"
            }
          >
            {product.ativo ? "Ativo" : "Pausado"}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Estoque: <span className="font-medium text-foreground">{product.estoque}</span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={editHref} />}
          >
            Editar
          </Button>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={`${editHref}#estoque`} />}
          >
            Estoque
          </Button>
        </div>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href={`/product/${encodeURIComponent(product.id)}`} />}
        >
          Visualizar
        </Button>
      </div>
    </Card>
  )
}

export function ArtisanProductsPage() {
  const [page, setPage] = useState<PageState>({ status: "loading" })
  const [filter, setFilter] = useState<ProductFilter>("todos")
  const [search, setSearch] = useState("")
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let active = true

    async function loadProducts() {
      try {
        const profile = await getArtisanProfile()
        const products = await getProductsByArtisan(profile.identificadorArtesao)
        if (active) setPage({ status: "ready", profile, products })
      } catch (error) {
        if (active) setPage({ status: "error", message: getErrorMessage(error) })
      }
    }

    void loadProducts()

    return () => {
      active = false
    }
  }, [retryCount])

  const visibleProducts = useMemo(() => {
    if (page.status !== "ready") return []
    const term = search.trim().toLocaleLowerCase("pt-BR")

    return page.products.filter((product) => {
      const matchesFilter =
        filter === "todos" ||
        (filter === "ativos" && product.ativo) ||
        (filter === "pausados" && !product.ativo)
      const matchesSearch =
        !term ||
        [product.nome, product.categoria]
          .some((value) => value.toLocaleLowerCase("pt-BR").includes(term))
      return matchesFilter && matchesSearch
    })
  }, [filter, page, search])

  const user =
    page.status === "ready"
      ? {
          name: page.profile.nomeCompleto || "Artesão",
          email: page.profile.enderecoEmail || "",
        }
      : undefined

  return (
    <ArtisanPageLayout title="Meus produtos" user={user}>
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
            Meus produtos
          </h1>
          <p className="text-sm text-muted-foreground">
            Aqui você encontra tudo o que já publicou na loja.
          </p>
        </div>
        <Button nativeButton={false} render={<Link href="/artesao/produtos/novo" />}>
          <PackagePlus aria-hidden />
          Novo produto
        </Button>
      </section>

      {page.status === "loading" ? (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando seus produtos...
        </p>
      ) : page.status === "error" ? (
        <Card className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
            <div>
              <h2 className="font-semibold">Não foi possível carregar seus produtos</h2>
              <p className="mt-1 text-sm text-muted-foreground">{page.message}</p>
            </div>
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
      ) : (
        <>
          <section className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" aria-label="Filtrar produtos">
              {filters.map((option) => {
                const count =
                  option.id === "todos"
                    ? page.products.length
                    : page.products.filter((product) =>
                        option.id === "ativos" ? product.ativo : !product.ativo,
                      ).length

                return (
                  <Button
                    key={option.id}
                    type="button"
                    size="sm"
                    variant={filter === option.id ? "default" : "outline"}
                    aria-pressed={filter === option.id}
                    onClick={() => setFilter(option.id)}
                  >
                    {option.label} ({count})
                  </Button>
                )
              })}
            </div>
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar produto..."
                aria-label="Buscar produto"
                className="pl-9"
              />
            </div>
          </section>

          <section id="estoque" aria-label="Lista de produtos">
            {visibleProducts.length === 0 ? (
              <Card className="flex flex-col items-center gap-3 p-8 text-center">
                <PackagePlus className="size-8 text-muted-foreground" aria-hidden />
                <div className="grid gap-1">
                  <h2 className="font-semibold">
                    {page.products.length === 0
                      ? "Você ainda não publicou nenhum produto"
                      : "Nenhum produto encontrado"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {page.products.length === 0
                      ? "Cadastre seu primeiro produto para ele aparecer aqui."
                      : "Tente mudar os filtros ou o termo da busca."}
                  </p>
                </div>
                {page.products.length === 0 && (
                  <Button
                    nativeButton={false}
                    render={<Link href="/artesao/produtos/novo" />}
                  >
                    Cadastrar produto
                  </Button>
                )}
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </ArtisanPageLayout>
  )
}
