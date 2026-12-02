import api from "@/services/api"
import { getProductsByArtisan } from "@/services/productsService"
import type { ProductApiData } from "@/types/product"

export interface ArtisanDashboardProfile {
  papelUsuario: string
  identificadorArtesao: string
  nomeCompleto?: string
  enderecoEmail?: string
  statusCuradoria?: string
}

export async function getArtisanProfile(): Promise<ArtisanDashboardProfile> {
  const { data: profile } = await api.get<
    Omit<ArtisanDashboardProfile, "identificadorArtesao"> & {
      identificadorArtesao?: string
    }
  >("/auth/me")

  if (profile.papelUsuario !== "ARTESAO" || !profile.identificadorArtesao) {
    throw new Error("A sessão atual não pertence a um artesão.")
  }

  return { ...profile, identificadorArtesao: profile.identificadorArtesao }
}

export async function getArtisanDashboard(): Promise<{
  profile: ArtisanDashboardProfile
  products: ProductApiData[]
}> {
  const profile = await getArtisanProfile()
  const products = await getProductsByArtisan(profile.identificadorArtesao)

  return { profile, products }
}
