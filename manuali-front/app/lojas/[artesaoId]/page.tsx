import { Suspense } from "react"
import { StorefrontShell } from "@/components/layout/storefront-shell"
import { ArtisanShopDetailPage } from "@/components/artisan/artisan-shop-detail-page"

export default function ArtisanShopRoute({
  params,
}: {
  params: Promise<{ artesaoId: string }>
}) {
  return (
    <StorefrontShell>
      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
            <p role="status" className="text-sm text-muted-foreground">
              Carregando loja...
            </p>
          </main>
        }
      >
        <ArtisanShopRouteContent params={params} />
      </Suspense>
    </StorefrontShell>
  )
}

async function ArtisanShopRouteContent({
  params,
}: {
  params: Promise<{ artesaoId: string }>
}) {
  const { artesaoId } = await params
  return <ArtisanShopDetailPage artisanId={artesaoId} />
}
