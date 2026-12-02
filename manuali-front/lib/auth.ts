export type SessaoUsuario = {
  tokenAcessoJwt: string
  papelUsuario: "ARTESAO" | "CONSUMIDOR" | "ADMIN"
  nomeCompleto?: string
  enderecoEmail?: string
  identificadorUsuario?: string
  identificadorArtesao?: string
}

const STORAGE_KEY = "manuali_sessao"

export function salvarSessao(sessao: SessaoUsuario) {
  if (typeof window === "undefined") return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessao))
}

export function obterSessao(): SessaoUsuario | null {
  if (typeof window === "undefined") return null
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as SessaoUsuario
  } catch {
    return null
  }
}

export function limparSessao() {
  if (typeof window === "undefined") return
  localStorage.removeItem(STORAGE_KEY)
}
