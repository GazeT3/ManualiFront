import type { Metadata } from "next"
import { AddressStep } from "@/components/checkout/address-step"

export const metadata: Metadata = { title: "Endereço | Manuali" }

export default function Page() {
  return <AddressStep />
}
