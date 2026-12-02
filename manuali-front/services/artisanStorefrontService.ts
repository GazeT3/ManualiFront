import { searchProducts } from "@/services/productsService"
import type { ProductApiData } from "@/types/product"

export interface ArtisanStorefront {
  artisanId: string
  products: ProductApiData[]
}

export async function getPublicArtisanStores(): Promise<ArtisanStorefront[]> {
  const products = await searchProducts({ ativo: true })
  const stores = new Map<string, ProductApiData[]>()

  for (const product of products) {
    if (!product.artesaoId) continue
    const artisanProducts = stores.get(product.artesaoId) ?? []
    artisanProducts.push(product)
    stores.set(product.artesaoId, artisanProducts)
  }

  return [...stores.entries()]
    .map(([artisanId, artisanProducts]) => ({ artisanId, products: artisanProducts }))
    .sort((a, b) => a.artisanId.localeCompare(b.artisanId, "pt-BR"))
}

export async function getPublicArtisanStore(
  artisanId: string,
): Promise<ArtisanStorefront | null> {
  const stores = await getPublicArtisanStores()
  return stores.find((store) => store.artisanId === artisanId) ?? null
}
