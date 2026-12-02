export const formatBRL = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR")

export const formatCep = (cep: string) => {
  const digits = cep.replace(/\D/g, "")
  return digits.length === 8 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : cep
}
