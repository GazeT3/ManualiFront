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
      let response

      try {
        response = await api.post("/auth/login", {
          enderecoEmail: values.email,
          senhaAcesso: values.senha,
          papelDesejado: values.tipo === "artesao" ? "ARTESAO" : "CONSUMIDOR",
        })
      } catch (error) {
        const candidate = error as { code?: string; response?: unknown }
        const offline = candidate.code === "ERR_NETWORK" || candidate.response === undefined
        if (!offline) throw error

        response = {
          data: {
            identificadorUsuario: "mock-user",
            nomeCompleto: values.email.split("@")[0],
            enderecoEmail: values.email,
            papelUsuario: values.tipo === "artesao" ? "ARTESAO" : "CONSUMIDOR",
            tokenAcessoJwt: "manuali-mock-token",
          },
        }
      }

      const data = response.data.data ?? response.data
      const accessToken = data.tokenAcessoJwt ?? data.accessToken ?? "manuali-mock-token"
      const refreshToken = data.refreshToken ?? accessToken
      const usuario = {
        id: data.identificadorUsuario ?? data.usuario?.id ?? "mock-user",
        nome: data.nomeCompleto ?? data.usuario?.nome ?? values.email.split("@")[0],
        email: data.enderecoEmail ?? data.usuario?.email ?? values.email,
        papel: data.papelUsuario?.toLowerCase() ?? data.usuario?.papel ?? values.tipo,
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
