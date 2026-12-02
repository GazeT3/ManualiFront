"use client"

import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import axios from "axios"
import { ImagePlus, Package, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { ArtisanPageLayout } from "@/components/artisan/artisan-page-layout"
import { ProductImage } from "@/components/product/product-image"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { getArtisanProfile } from "@/services/artisanDashboardService"
import {
  createArtisanProduct,
  getProductCategories,
  getProductsByArtisan,
  updateArtisanProduct,
  type ProductCategoryOption,
  type ProductWriteData,
} from "@/services/productsService"
import type { ProductApiData } from "@/types/product"

type ProductFormValues = {
  nome: string
  categoria: string
  descricao: string
  preco: string
  estoque: string
  historia: string
  fotos: string[]
  ativo: boolean
}

type PageState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready"
      profile: Awaited<ReturnType<typeof getArtisanProfile>>
      categories: ProductCategoryOption[]
      product?: ProductApiData
    }

const initialForm: ProductFormValues = {
  nome: "",
  categoria: "",
  descricao: "",
  preco: "",
  estoque: "",
  historia: "",
  fotos: [],
  ativo: true,
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ erro?: string }>(error)) {
    return error.response?.data?.erro ?? "Não foi possível salvar o produto."
  }
  return error instanceof Error
    ? error.message
    : "Não foi possível salvar o produto."
}

function isPublicImageUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === "https:" || url.protocol === "http:"
  } catch {
    return false
  }
}

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  })
}

export function ArtisanProductForm({ productId }: { productId?: string }) {
  const router = useRouter()
  const [page, setPage] = useState<PageState>({ status: "loading" })
  const [form, setForm] = useState<ProductFormValues>(initialForm)
  const [photoUrl, setPhotoUrl] = useState("")
  const [formError, setFormError] = useState<string | null>(null)
  const [savingMode, setSavingMode] = useState<boolean | null>(null)

  useEffect(() => {
    let active = true

    async function loadForm() {
      try {
        const [profile, categories] = await Promise.all([
          getArtisanProfile(),
          getProductCategories(),
        ])
        let product: ProductApiData | undefined

        if (productId) {
          const products = await getProductsByArtisan(profile.identificadorArtesao)
          product = products.find((item) => item.id === productId)
          if (!product) {
            throw new Error("Este produto não pertence à sua conta.")
          }
        }

        if (active) {
          setPage({ status: "ready", profile, categories, product })
          if (product) {
            setForm({
              nome: product.nome,
              categoria: product.categoria,
              descricao: product.descricao,
              preco: String(product.preco),
              estoque: String(product.estoque),
              historia: product.historia,
              fotos: product.fotos,
              ativo: product.ativo,
            })
          }
        }
      } catch (error) {
        if (active) setPage({ status: "error", message: getErrorMessage(error) })
      }
    }

    void loadForm()

    return () => {
      active = false
    }
  }, [productId])

  const user =
    page.status === "ready"
      ? {
          name: page.profile.nomeCompleto || "Artesão",
          email: page.profile.enderecoEmail || "",
        }
      : undefined

  function updateForm<Key extends keyof ProductFormValues>(
    key: Key,
    value: ProductFormValues[Key],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function addPhoto() {
    const url = photoUrl.trim()
    if (!isPublicImageUrl(url)) {
      setFormError("Informe uma URL pública de imagem começando com http:// ou https://.")
      return
    }
    if (form.fotos.includes(url)) {
      setFormError("Esta foto já foi adicionada.")
      return
    }
    if (form.fotos.length >= 5) {
      setFormError("Adicione no máximo cinco fotos por produto.")
      return
    }

    setFormError(null)
    updateForm("fotos", [...form.fotos, url])
    setPhotoUrl("")
  }

  async function saveProduct(ativo: boolean) {
    if (page.status !== "ready") return

    const preco = Number(form.preco)
    const estoque = Number(form.estoque)

    if (!form.nome.trim() || !form.categoria || !form.descricao.trim()) {
      setFormError("Preencha nome, categoria e descrição do produto.")
      return
    }
    if (!Number.isFinite(preco) || preco <= 0) {
      setFormError("Informe um preço maior que zero.")
      return
    }
    if (!Number.isInteger(estoque) || estoque < 0) {
      setFormError("Informe uma quantidade inteira igual ou maior que zero.")
      return
    }
    if (form.fotos.length === 0) {
      setFormError("Adicione pelo menos uma foto por URL para publicar o produto.")
      return
    }

    const product: ProductWriteData = {
      nome: form.nome.trim(),
      categoria: form.categoria,
      descricao: form.descricao.trim(),
      preco,
      estoque,
      historia: form.historia.trim(),
      fotos: form.fotos,
      ativo,
      artesaoId: page.profile.identificadorArtesao,
    }

    setFormError(null)
    setSavingMode(ativo)
    try {
      if (productId) {
        await updateArtisanProduct(productId, product)
        toast.success(ativo ? "Produto atualizado." : "Produto salvo como pausado.")
      } else {
        await createArtisanProduct(product)
        toast.success(ativo ? "Produto publicado." : "Produto salvo como pausado.")
      }
      router.push("/artesao/produtos")
    } catch (error) {
      setFormError(getErrorMessage(error))
    } finally {
      setSavingMode(null)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void saveProduct(form.ativo)
  }

  return (
    <ArtisanPageLayout
      title={productId ? "Editar produto" : "Novo produto"}
      user={user}
    >
      <section className="grid gap-1">
        <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
          {productId ? "Editar produto" : "Cadastrar novo produto"}
        </h1>
        <p className="text-sm text-muted-foreground">
          Preencha as informações para publicar ou atualizar sua peça na loja.
        </p>
      </section>

      {page.status === "loading" ? (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando formulário...
        </p>
      ) : page.status === "error" ? (
        <Card className="p-5">
          <h2 className="font-semibold">Não foi possível abrir o formulário</h2>
          <p className="mt-1 text-sm text-muted-foreground">{page.message}</p>
          <Button
            className="mt-4"
            variant="outline"
            nativeButton={false}
            render={<Link href="/artesao/produtos" />}
          >
            Voltar para meus produtos
          </Button>
        </Card>
      ) : (
        <form onSubmit={handleSubmit} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.8fr)]">
          <Card className="gap-5 p-4 shadow-sm sm:p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">
                Nome do produto <span className="text-destructive">*</span>
                <Input
                  required
                  maxLength={100}
                  value={form.nome}
                  onChange={(event) => updateForm("nome", event.target.value)}
                  placeholder="Ex.: Vaso de cerâmica azul"
                />
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Categoria <span className="text-destructive">*</span>
                <select
                  required
                  value={form.categoria}
                  onChange={(event) => updateForm("categoria", event.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="">Selecione uma categoria</option>
                  {page.categories.map((category) => (
                    <option
                      key={category.identificadorCategoria}
                      value={category.nomeCategoria}
                    >
                      {category.nomeCategoria}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-medium md:col-span-2">
                Descrição <span className="text-destructive">*</span>
                <Textarea
                  required
                  maxLength={500}
                  rows={3}
                  value={form.descricao}
                  onChange={(event) => updateForm("descricao", event.target.value)}
                  placeholder="Conte mais sobre a peça e seus detalhes."
                />
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Preço (R$) <span className="text-destructive">*</span>
                <Input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.preco}
                  onChange={(event) => updateForm("preco", event.target.value)}
                  placeholder="Ex.: 189,90"
                />
              </label>

              <label id="estoque" className="grid gap-1.5 text-sm font-medium">
                Quantidade em estoque <span className="text-destructive">*</span>
                <Input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={form.estoque}
                  onChange={(event) => updateForm("estoque", event.target.value)}
                  placeholder="Ex.: 10"
                />
              </label>

              <label className="grid gap-1.5 text-sm font-medium md:col-span-2">
                História da peça
                <Textarea
                  maxLength={2000}
                  rows={3}
                  value={form.historia}
                  onChange={(event) => updateForm("historia", event.target.value)}
                  placeholder="Conte a origem, o processo e o significado desta peça."
                />
              </label>
            </div>

            <section className="grid gap-3">
              <div>
                <h2 className="text-sm font-semibold">
                  Fotos do produto <span className="text-destructive">*</span>
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  A API aceita URLs de imagens públicas; envio de arquivos ainda não está disponível.
                </p>
              </div>
              <div className="grid gap-2 rounded-xl border border-dashed p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <label className="grid gap-1.5 text-sm">
                  URL da foto
                  <Input
                    type="url"
                    value={photoUrl}
                    onChange={(event) => setPhotoUrl(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault()
                        addPhoto()
                      }
                    }}
                    placeholder="https://..."
                    aria-label="URL da foto do produto"
                  />
                </label>
                <Button type="button" variant="outline" onClick={addPhoto}>
                  <ImagePlus aria-hidden />
                  Adicionar foto
                </Button>
              </div>
              {form.fotos.length > 0 && (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {form.fotos.map((url, index) => (
                    <li
                      key={url}
                      className="relative overflow-hidden rounded-lg border"
                    >
                      <ProductImage
                        key={url}
                        src={url}
                        alt={`Foto ${index + 1} do produto`}
                        className="aspect-square w-full"
                      />
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="destructive"
                        className="absolute top-1 right-1"
                        onClick={() =>
                          updateForm(
                            "fotos",
                            form.fotos.filter((photo) => photo !== url),
                          )
                        }
                        aria-label={`Remover foto ${index + 1}`}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.ativo}
                onChange={(event) => updateForm("ativo", event.target.checked)}
                className="mt-0.5 size-4 accent-primary"
              />
              <span>
                Publicar este produto na loja
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Desmarque para salvar o produto pausado.
                </span>
              </span>
            </label>

            {formError && (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                nativeButton={false}
                render={<Link href="/artesao/produtos" />}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={savingMode !== null}
                onClick={() => void saveProduct(false)}
              >
                {savingMode === false ? "Salvando..." : "Salvar pausado"}
              </Button>
              <Button type="submit" disabled={savingMode !== null}>
                {savingMode === true
                  ? "Salvando..."
                  : productId
                    ? "Salvar alterações"
                    : "Publicar produto"}
              </Button>
            </div>
          </Card>

          <Card className="gap-4 p-4 shadow-sm sm:p-5 lg:sticky lg:top-6">
            <div>
              <h2 className="font-display text-lg font-semibold">Pré-visualização</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Assim seu produto aparece na loja.
              </p>
            </div>
            <div className="overflow-hidden rounded-xl border bg-background">
              {form.fotos[0] ? (
                <ProductImage
                  key={form.fotos[0]}
                  src={form.fotos[0]}
                  alt={form.nome || "Pré-visualização do produto"}
                  className="aspect-[4/3] w-full"
                />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center bg-muted text-muted-foreground">
                  <Package className="size-10" aria-hidden />
                </div>
              )}
              <div className="grid gap-2 p-4">
                <h3 className="font-semibold">
                  {form.nome || "Nome do produto"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {form.categoria || "Categoria"}
                </p>
                <p className="font-display text-lg font-bold text-primary">
                  {form.preco && Number(form.preco) > 0
                    ? formatCurrency(Number(form.preco))
                    : "R$ 0,00"}
                </p>
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span
                    className={
                      form.estoque && Number(form.estoque) > 0
                        ? "size-2 rounded-full bg-emerald-500"
                        : "size-2 rounded-full bg-muted-foreground"
                    }
                  />
                  {form.estoque && Number(form.estoque) > 0
                    ? "Em estoque"
                    : "Sem estoque"}
                </p>
              </div>
            </div>
          </Card>
        </form>
      )}
    </ArtisanPageLayout>
  )
}
