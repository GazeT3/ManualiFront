import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

const steps = ["Carrinho", "Pagamento", "Endereço"] as const

interface CheckoutStepsProps {
  /** 2 = Pagamento, 3 = Endereço, 4 = tudo concluído */
  current: 2 | 3 | 4
}

export function CheckoutSteps({ current }: CheckoutStepsProps) {
  return (
    <nav aria-label="Etapas do pedido">
      <ol className="flex items-center gap-4 sm:gap-6">
        {steps.map((label, index) => {
          const number = index + 1
          const done = number < current
          const active = number === current

          return (
            <li
              key={label}
              aria-current={active ? "step" : undefined}
              className="flex items-center gap-2"
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  done && "bg-secondary text-secondary-foreground",
                  active && "bg-primary text-primary-foreground",
                  !done && !active && "bg-muted text-muted-foreground"
                )}
              >
                {done ? <Check className="size-3.5" aria-hidden /> : number}
                {done && <span className="sr-only">(concluída)</span>}
              </span>
              <span
                className={cn(
                  "text-xs sm:text-sm",
                  active ? "font-semibold text-foreground" : "text-muted-foreground"
                )}
              >
                {label}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
