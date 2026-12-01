"use client"

import Link from "next/link"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FormField } from "@/components/auth/form-field"
import { PasswordInput } from "@/components/auth/password-input"
import { loginSchema, type LoginValues, type UserType } from "@/lib/validations/auth"
import { api } from "@/services/api"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

export function LoginForm() {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { tipo: "artesao", email: "", senha: "" },
  })

  const tipo = useWatch({ control, name: "tipo" })

  async function onSubmit(values: LoginValues) {
    try {
      const usernameCandidates = [values.email, values.email.split("@")[0]]
      let response
      let lastError
      let usedMock = false

      for (const username of usernameCandidates) {
        try {
          response = await api.post("/auth/login", {
            username,
            password: values.senha,
            tipo: values.tipo === "artesao" ? "artesao" : "usuario",
          })
          break
        } catch (error) {
          lastError = error
          const candidate = error as { code?: string; response?: unknown }
          usedMock = candidate.code === "ERR_NETWORK" || candidate.response === undefined
          if (usedMock) break
        }
      }

      if (!response && !usedMock) throw lastError

      const data = response?.data?.data
      const accessToken = data?.accessToken ?? "manuali-mock-token"
      const refreshToken = data?.refreshToken ?? "manuali-mock-refresh-token"
      const usuario = data?.usuario ?? {
        id: "mock-user",
        nome: values.email.split("@")[0],
        email: values.email,
        papel: values.tipo === "artesao" ? "artesao" : "comprador",
      }
      localStorage.setItem("manuali:accessToken", accessToken)
      localStorage.setItem("manuali:refreshToken", refreshToken)
      localStorage.setItem("manuali:user", JSON.stringify(usuario))
      toast.success("Login realizado com sucesso!")
      router.push(values.tipo === "artesao" ? "/acervo" : "/")
      router.refresh()
    } catch {
      toast.error("E-mail/usuário ou senha inválidos")
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6">
      <div className="grid gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Olá novamente!</h1>
        <p className="text-sm text-muted-foreground">
          Escolha como deseja se conectar hoje.
        </p>
      </div>

      <Tabs value={tipo} onValueChange={(v) => setValue("tipo", v as UserType)}>
        <TabsList>
          <TabsTrigger
            value="artesao"
            className="data-[active]:!bg-primary data-[active]:text-primary-foreground"
          >
            Artesão
          </TabsTrigger>
          <TabsTrigger
            value="consumidor"
            className="data-[active]:!bg-primary data-[active]:text-primary-foreground"
          >
            Consumidor
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <FormField label="E-mail cadastrado" htmlFor="email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="exemplo@email.com"
          aria-invalid={!!errors.email}
          {...register("email")}
        />
      </FormField>

      <FormField
        label="Sua senha"
        htmlFor="senha"
        error={errors.senha?.message}
        action={
          <Link
            href="/recuperar-senha"
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Esqueceu a senha?
          </Link>
        }
      >
        <PasswordInput
          id="senha"
          autoComplete="current-password"
          placeholder="••••••••"
          aria-invalid={!!errors.senha}
          {...register("senha")}
        />
      </FormField>

      <Button type="submit" size="lg" disabled={isSubmitting}>
        Entrar no espaço
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Não tem uma conta?{" "}
        <Link href="/registro" className="font-medium text-primary underline-offset-4 hover:underline">
          Criar cadastro
        </Link>
      </p>
    </form>
  )
}
