import api from "@/services/api"
import { getProductsByArtisan } from "@/services/productsService"
import type { ProductApiData } from "@/types/product"

export interface ArtisanDashboardProfile {
  papelUsuario: string
  identificadorArtesao?: string
  nomeCompleto?: string
  enderecoEmail?: string
  statusCuradoria?: string
}

export async function getArtisanDashboard(): Promise<{
  profile: ArtisanDashboardProfile
  products: ProductApiData[]
}> {
  const { data: profile } = await api.get<ArtisanDashboardProfile>("/auth/me")

  if (profile.papelUsuario !== "ARTESAO" || !profile.identificadorArtesao) {
    throw new Error("A sessão atual não pertence a um artesão.")
  }

  const products = await getProductsByArtisan(profile.identificadorArtesao)

  return { profile, products }
}
