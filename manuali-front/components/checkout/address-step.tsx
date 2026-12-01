"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { FormField } from "@/components/auth/form-field"
import { useCart } from "@/components/cart/cart-context"
import { useCheckout } from "@/components/checkout/checkout-context"
import { CheckoutSteps } from "@/components/checkout/checkout-steps"
import { EmptyCheckout } from "@/components/checkout/empty-checkout"
import { OrderSummary } from "@/components/checkout/order-summary"
import { useOrders } from "@/hooks/use-orders"
import { paymentLabels } from "@/lib/constants/checkout"
import { enderecoSchema, type EnderecoValues } from "@/lib/validations/checkout"
import { api } from "@/services/api"
import { toast } from "sonner"

const maskCep = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 8)
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits
}

const FORM_ID = "endereco-form"

export function AddressStep() {
  const router = useRouter()
  const { items, clearCart } = useCart()
  const { payment, address, setAddress, setOrder } = useCheckout()
  const { addOrder } = useOrders()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EnderecoValues>({
    resolver: zodResolver(enderecoSchema),
    defaultValues: address ?? {
      cep: "",
      endereco: "",
      complemento: "",
      bairro: "",
      cidade: "",
      uf: "",
    },
  })

  if (items.length === 0) return <EmptyCheckout />

  async function onSubmit(values: EnderecoValues) {
    try {
      const enderecoCompleto = [
        values.endereco,
        values.complemento,
        values.bairro,
        values.cidade,
        values.uf,
      ].filter(Boolean).join(", ")
      let pedido: { id: string | number; data?: string; total?: number }

      try {
        await Promise.all(
          items.map((item) =>
            api.post("/carrinho/itens", {
              identificadorProduto: item.id,
              quantidade: item.quantity,
            }),
          ),
        )
        const response = await api.post("/checkout", {
          nomeComprador: "Comprador Manuali",
          enderecoEntrega: enderecoCompleto,
        })
        pedido = {
          id: response.data.identificadorPedido,
          data: response.data.dataCriacaoIso,
          total: Number(response.data.valorTotalEmCentavos ?? 0) / 100,
        }
      } catch (error: unknown) {
        const candidate = error as { code?: string; response?: unknown }
        if (candidate.code !== "ERR_NETWORK" && candidate.response !== undefined) throw error

        pedido = {
          id: `MNL-${Date.now().toString().slice(-8)}`,
          data: new Date().toISOString(),
        }
      }

      const id = String(pedido.id)
      const total = pedido.total ?? items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      )

      addOrder({
        id,
        createdAt: pedido.data ?? new Date().toISOString(),
        status: "pendente",
        payment,
        address: values,
        items: items.map(({ id, name, price, quantity }) => ({ id, name, price, quantity })),
        total,
      })
      setAddress(values)
      setOrder({ id, total })
      clearCart()
      router.push("/checkout/confirmacao")
    } catch (error: unknown) {
      const message =
        typeof error === "object" && error !== null && "response" in error
          ? (error as { response?: { data?: { erro?: { mensagem?: string } } } }).response?.data?.erro?.mensagem
          : undefined
      toast.error(message || "Não foi possível concluir o pedido")
    }
  }

  return (
    <div className="grid gap-6">
      <CheckoutSteps current={3} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        <section className="grid gap-5">
          <div className="grid gap-1">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
              Endereço de entrega
            </h1>
            <p className="text-sm text-muted-foreground">
              Informe onde você quer receber suas peças.
            </p>
          </div>

          <Card>
            <CardContent>
              <form
                id={FORM_ID}
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="grid gap-4 sm:grid-cols-2"
              >
                <FormField label="CEP" htmlFor="cep" error={errors.cep?.message}>
                  <Input
                    id="cep"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    placeholder="00000-000"
                    aria-invalid={!!errors.cep}
                    {...register("cep", {
                      onChange: (event) => {
                        event.target.value = maskCep(event.target.value)
                      },
                    })}
                  />
                </FormField>

                <FormField
                  label="Endereço"
                  htmlFor="endereco"
                  error={errors.endereco?.message}
                >
                  <Input
                    id="endereco"
                    autoComplete="street-address"
                    placeholder="Rua e número"
                    aria-invalid={!!errors.endereco}
                    {...register("endereco")}
                  />
                </FormField>

                <FormField
                  label="Complemento (opcional)"
                  htmlFor="complemento"
                  error={errors.complemento?.message}
                >
                  <Input
                    id="complemento"
                    placeholder="Apto, bloco, referência"
                    {...register("complemento")}
                  />
                </FormField>

                <FormField label="Bairro" htmlFor="bairro" error={errors.bairro?.message}>
                  <Input
                    id="bairro"
                    placeholder="Bairro"
                    aria-invalid={!!errors.bairro}
                    {...register("bairro")}
                  />
                </FormField>

                <div className="grid gap-4 sm:col-span-2 sm:grid-cols-[minmax(0,1fr)_7rem]">
                  <FormField label="Cidade" htmlFor="cidade" error={errors.cidade?.message}>
                    <Input
                      id="cidade"
                      autoComplete="address-level2"
                      placeholder="Cidade"
                      aria-invalid={!!errors.cidade}
                      {...register("cidade")}
                    />
                  </FormField>

                  <FormField label="UF" htmlFor="uf" error={errors.uf?.message}>
                    <Input
                      id="uf"
                      maxLength={2}
                      autoComplete="address-level1"
                      placeholder="PE"
                      className="uppercase"
                      aria-invalid={!!errors.uf}
                      {...register("uf", {
                        onChange: (event) => {
                          event.target.value = event.target.value.toUpperCase()
                        },
                      })}
                    />
                  </FormField>
                </div>
              </form>
            </CardContent>
          </Card>

          <Button
            variant="link"
            className="h-auto w-fit p-0 text-muted-foreground hover:text-foreground"
            render={<Link href="/checkout/pagamento" />}
            nativeButton={false}
          >
            <ArrowLeft />
            Voltar ao pagamento
          </Button>
        </section>

        <OrderSummary paymentLabel={paymentLabels[payment]}>
          <Button
            type="submit"
            form={FORM_ID}
            size="lg"
            className="w-full"
            disabled={isSubmitting}
          >
            Confirmar pedido
          </Button>
          <p className="text-xs text-muted-foreground">
            O pedido é registrado com status Pendente.
          </p>
        </OrderSummary>
      </div>
    </div>
  )
}
