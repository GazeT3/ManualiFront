import { ArtisanStoresPage } from "@/components/artisan/artisan-stores-page"
import { StorefrontShell } from "@/components/layout/storefront-shell"

export default function ArtisanStoresRoute() {
  return (
    <StorefrontShell>
      <ArtisanStoresPage />
    </StorefrontShell>
  )
}
