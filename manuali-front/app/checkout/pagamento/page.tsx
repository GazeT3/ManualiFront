import type { Metadata } from "next"
import { PaymentStep } from "@/components/checkout/payment-step"

export const metadata: Metadata = { title: "Pagamento | Manuali" }

export default function Page() {
  return <PaymentStep />
}
