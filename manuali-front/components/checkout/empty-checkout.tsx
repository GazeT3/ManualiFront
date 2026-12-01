import Link from "next/link"
import { ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"

export function EmptyCheckout() {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <ShoppingBag className="size-10 text-muted-foreground" aria-hidden />
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-semibold">Seu carrinho está vazio</h1>
        <p className="text-sm text-muted-foreground">
          Adicione algumas peças para finalizar o pedido.
        </p>
      </div>
      <Button size="lg" render={<Link href="/acervo" />} nativeButton={false}>
        Ver acervo
      </Button>
    </div>
  )
}
