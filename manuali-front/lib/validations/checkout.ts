import { z } from "zod"

const onlyDigits = (value: string) => value.replace(/\D/g, "")

export const enderecoSchema = z.object({
  cep: z
    .string()
    .refine((v) => onlyDigits(v).length === 8, "Informe um CEP válido com 8 dígitos"),
  endereco: z.string().trim().min(3, "Informe a rua e o número"),
  complemento: z.string().optional(),
  bairro: z.string().trim().min(2, "Informe o bairro"),
  cidade: z.string().trim().min(2, "Informe a cidade"),
  uf: z
    .string()
    .trim()
    .length(2, "Use 2 letras")
    .regex(/^[A-Za-z]{2}$/, "Use 2 letras"),
})

export type EnderecoValues = z.infer<typeof enderecoSchema>
