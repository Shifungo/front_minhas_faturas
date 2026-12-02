/**
 * Sessão da SPA.
 *
 * O token vive apenas em memória (`docs/08-frontend.md` §5.3): recarregar a página
 * exige autenticar de novo, e nenhum segredo fica acessível a scripts persistentes.
 */

let sessionToken: string | null = null

export function getSessionToken(): string | null {
  return sessionToken
}

export function setSessionToken(token: string): void {
  const normalized = token.trim()
  sessionToken = normalized.length > 0 ? normalized : null
}

export function clearSession(): void {
  sessionToken = null
}

export function hasSession(): boolean {
  return sessionToken !== null
}
