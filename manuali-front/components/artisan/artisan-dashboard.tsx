"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useState } from "react"
import axios from "axios"
import {
  BadgeCheck,
  CircleAlert,
  CircleDollarSign,
  Package,
  ShoppingBag,
} from "lucide-react"
import { ArtisanSidebar } from "@/components/layout/artisan-sidebar"
import { SiteHeader } from "@/components/site-header"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { getArtisanDashboard } from "@/services/artisanDashboardService"
import type { ProductApiData } from "@/types/product"

type DashboardState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready"
      profile: Awaited<ReturnType<typeof getArtisanDashboard>>["profile"]
      products: ProductApiData[]
    }

const sidebarStyle = {
  "--sidebar-width": "calc(var(--spacing) * 72)",
  "--header-height": "calc(var(--spacing) * 12)",
} as React.CSSProperties

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ erro?: string }>(error)) {
    if (error.response?.status === 401) {
      return "Sua sessão expirou. Entre novamente para acessar o painel."
    }
    return error.response?.data?.erro ?? "Não foi possível carregar os dados do painel."
  }
  return error instanceof Error
    ? error.message
    : "Não foi possível carregar os dados do painel."
}

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  })
}

function getCuradoriaLabel(status?: string) {
  if (!status) return "Não informado"
  if (status === "aprovado") return "Aprovado"
  if (status === "pendente") return "Em análise"
  return status.replaceAll("_", " ")
}

function ProductThumbnail({ product }: { product: ProductApiData }) {
  const [imageFailed, setImageFailed] = useState(false)
  const image = product.fotos[0]

  if (!image || imageFailed) {
    return (
      <Avatar className="size-14 rounded-lg bg-secondary text-secondary-foreground">
        <AvatarFallback className="rounded-lg">
          <Package className="size-6" aria-hidden />
        </AvatarFallback>
      </Avatar>
    )
  }

  return (
    <Image
      src={image}
      alt=""
      width={56}
      height={56}
      unoptimized
      onError={() => setImageFailed(true)}
      className="size-14 shrink-0 rounded-lg object-cover"
    />
  )
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  icon: typeof Package
}) {
  return (
    <Card className="gap-3 p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className="font-display text-2xl font-semibold tracking-tight">{value}</p>
      <p className="text-xs text-muted-foreground">{detail}</p>
    </Card>
  )
}

export function ArtisanDashboard() {
  const [dashboard, setDashboard] = useState<DashboardState>({ status: "loading" })
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let active = true

    getArtisanDashboard()
      .then(({ profile, products }) => {
        if (active) setDashboard({ status: "ready", profile, products })
      })
      .catch((error: unknown) => {
        if (active) setDashboard({ status: "error", message: getErrorMessage(error) })
      })

    return () => {
      active = false
    }
  }, [retryCount])

  const profile = dashboard.status === "ready" ? dashboard.profile : undefined
  const sidebarUser = profile
    ? {
        name: profile.nomeCompleto || "Artesão",
        email: profile.enderecoEmail || "",
      }
    : undefined
  const firstName = profile?.nomeCompleto?.trim().split(/\s+/)[0] || "artesão"
  const activeProducts =
    dashboard.status === "ready"
      ? dashboard.products.filter((product) => product.ativo).length
      : 0
  const curadoria = getCuradoriaLabel(profile?.statusCuradoria)

  return (
    <SidebarProvider style={sidebarStyle}>
      <ArtisanSidebar variant="inset" user={sidebarUser} />
      <SidebarInset>
        <SiteHeader title="Painel do artesão" />
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-4 py-6 sm:px-6 md:gap-9 md:py-9">
          <section className="grid gap-1">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
              Olá, {firstName}!
            </h1>
            <p className="text-sm text-muted-foreground">
              Aqui está um resumo do seu negócio.
            </p>
          </section>

          {dashboard.status === "loading" ? (
            <p role="status" className="text-sm text-muted-foreground">
              Carregando dados do painel...
            </p>
          ) : dashboard.status === "error" ? (
            <Card className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
                <div>
                  <h2 className="font-semibold">Não foi possível carregar o painel</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{dashboard.message}</p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDashboard({ status: "loading" })
                  setRetryCount((count) => count + 1)
                }}
              >
                Tentar novamente
              </Button>
            </Card>
          ) : (
            <>
              <section
                aria-label="Resumo do negócio"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                <MetricCard
                  label="Total de vendas"
                  value="—"
                  detail="Métrica individual indisponível na API"
                  icon={CircleDollarSign}
                />
                <MetricCard
                  label="Pedidos"
                  value="—"
                  detail="Listagem individual indisponível na API"
                  icon={ShoppingBag}
                />
                <MetricCard
                  label="Produtos ativos"
                  value={String(activeProducts)}
                  detail={`${dashboard.products.length} produtos no seu ateliê`}
                  icon={Package}
                />
                <Card className="gap-3 p-4 shadow-sm sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-muted-foreground">Seu perfil</p>
                    <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                      <BadgeCheck className="size-4" aria-hidden />
                    </span>
                  </div>
                  <p className="font-display text-2xl font-semibold tracking-tight">
                    {curadoria}
                  </p>
                  <p className="text-xs text-muted-foreground">Status informado pela API</p>
                </Card>
              </section>

              <section className="grid gap-4">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-semibold tracking-tight">
                      Vendas recentes
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      A API ainda não fornece pedidos filtrados com segurança por artesão.
                    </p>
                  </div>
                </div>
                <Card className="flex items-start gap-3 p-4 text-sm text-muted-foreground sm:p-5">
                  <ShoppingBag className="mt-0.5 size-5 shrink-0" aria-hidden />
                  <p>
                    Para não exibir pedidos de outros artesãos, esta seção ficará vazia até
                    a API disponibilizar uma consulta individual.
                  </p>
                </Card>
              </section>

              <section className="grid gap-4">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-semibold tracking-tight">
                      Produtos do seu ateliê
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Produtos carregados da sua conta na API.
                    </p>
                  </div>
                </div>
                {dashboard.products.length === 0 ? (
                  <Card className="p-5 text-sm text-muted-foreground">
                    Nenhum produto foi encontrado para este ateliê.
                  </Card>
                ) : (
                  <ul className="grid gap-3">
                    {dashboard.products.slice(0, 5).map((product) => (
                      <li key={product.id}>
                        <Link
                          href={`/product/${product.id}`}
                          className="flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-muted/40 sm:gap-4 sm:p-4"
                        >
                          <ProductThumbnail product={product} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-foreground">
                              {product.nome}
                            </span>
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {product.ativo ? "Ativo" : "Inativo"} · Estoque: {product.estoque}
                            </span>
                          </span>
                          <span className="shrink-0 text-sm font-semibold text-primary">
                            {formatCurrency(product.preco)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
