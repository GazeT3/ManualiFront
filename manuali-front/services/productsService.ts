import { api } from "./api";
import type { ProductApiData, ProductSearchParams } from "@/types/product";
import { mockProducts } from "@/lib/mock-data";

function isNetworkError(error: unknown) {
  if (typeof error !== "object" || error === null) return false;
  const candidate = error as { code?: string; response?: unknown };
  return candidate.code === "ERR_NETWORK" || candidate.response === undefined;
}

export async function getAllProducts(limite?: number): Promise<ProductApiData[]> {
  try {
    const { data } = await api.get<{ data: ProductApiData[] } | ProductApiData[]>(
      "/produtos",
      { params: { ativo: true, tamanho: limite ?? 20 } },
    );
    const produtos = Array.isArray(data) ? data : data.data;
    return limite === undefined ? produtos : produtos.slice(0, limite);
  } catch (error) {
    if (!isNetworkError(error)) throw error;
    return limite === undefined ? mockProducts : mockProducts.slice(0, limite);
  }
}

export async function getProductById(id: string): Promise<ProductApiData> {
  try {
    const { data } = await api.get<{ data: ProductApiData }>(`/produtos/${encodeURIComponent(id)}`);
    return data.data;
  } catch (error) {
    if (!isNetworkError(error)) throw error;
    const product = mockProducts.find((item) => item.id === id);
    if (!product) throw new Error("Produto não encontrado");
    return product;
  }
}

export async function searchProducts(
  params: ProductSearchParams = {},
  signal?: AbortSignal,
): Promise<ProductApiData[]> {
  const nome = params.nome?.trim();
  const categoria = params.categoria?.trim();

  try {
    const { data } = await api.get<ProductApiData[] | { data: ProductApiData[] }>(
      "/produtos",
      {
        signal,
        params: {
          q: nome || undefined,
          categoria: categoria || undefined,
          ativo: params.ativo,
        },
      },
    );

    // aceita tanto [ ... ] quanto { data: [ ... ] }
    return Array.isArray(data) ? data : (data?.data ?? []);
  } catch (error) {
    if (!isNetworkError(error)) throw error;

    const nomeBusca = nome?.toLocaleLowerCase("pt-BR");
    const categoriaBusca = categoria?.toLocaleLowerCase("pt-BR");
    return mockProducts.filter((produto) => {
      if (params.ativo !== undefined && produto.ativo !== params.ativo) return false;
      if (nomeBusca && !produto.nome.toLocaleLowerCase("pt-BR").includes(nomeBusca)) return false;
      if (categoriaBusca && !produto.categoria.toLocaleLowerCase("pt-BR").includes(categoriaBusca)) return false;
      return true;
    });
  }
}