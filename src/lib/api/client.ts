import createClient, { type Middleware } from 'openapi-fetch'
import type { paths } from '@/lib/api/schema'
import { clearSession, getSessionToken } from '@/lib/api/session'
import { toApiError } from '@/lib/problem-details'

/**
 * Base URL da API. `VITE_API_URL` é a única variável de ambiente do projeto
 * (`docs/08-frontend.md` §3.1); o fallback coincide com o perfil `http` do
 * `launchSettings.json` da API.
 */
export const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:5220'

export type ApiClient = ReturnType<typeof createClient<paths>>

export interface ApiClientOptions {
  readonly baseUrl?: string
  readonly fetch?: (input: Request) => Promise<Response>
}

type UnauthorizedListener = () => void

const unauthorizedListeners = new Set<UnauthorizedListener>()

/**
 * Registra um ouvinte chamado quando a API responde `401`.
 *
 * A guarda de rota (F2) usa este gancho para navegar até `/login` preservando a
 * rota de origem; sem ouvinte, o cliente redireciona diretamente.
 */
export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener)
  return () => {
    unauthorizedListeners.delete(listener)
  }
}

function redirectToLogin(): void {
  if (typeof window === 'undefined' || window.location.pathname === '/login') {
    return
  }

  const origem = `${window.location.pathname}${window.location.search}`
  window.location.assign(`/login?redirect=${encodeURIComponent(origem)}`)
}

function notifyUnauthorized(): void {
  if (unauthorizedListeners.size === 0) {
    redirectToLogin()
    return
  }

  for (const listener of unauthorizedListeners) {
    listener()
  }
}

/**
 * Cria um cliente tipado pelo `schema.d.ts`.
 *
 * Responsabilidades: injetar `Authorization: Bearer <token>` quando houver sessão
 * e descartar a sessão + notificar a guarda em `401` (§5.3).
 */
export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const client = createClient<paths>({
    baseUrl: options.baseUrl ?? API_BASE_URL,
    credentials: 'include',
    ...(options.fetch ? { fetch: options.fetch } : {}),
  })

  const middleware: Middleware = {
    onRequest({ request }) {
      const token = getSessionToken()
      if (token) {
        request.headers.set('Authorization', `Bearer ${token}`)
      }
      return request
    },
    onResponse({ response }) {
      if (response.status !== 401) {
        return
      }

      clearSession()
      notifyUnauthorized()
    },
  }

  client.use(middleware)
  return client
}

/** Cliente compartilhado por todas as features. */
export const api = createApiClient()

/**
 * Adapta o resultado do `openapi-fetch` para uso direto em `queryFn`/`mutationFn`:
 * devolve o dado tipado ou lança um {@link import('@/lib/problem-details').ApiError}.
 */
export function expectOk<T>(result: { data?: T; error?: unknown; response: Response }): T {
  if (result.error !== undefined) {
    throw toApiError(result.response.status, result.error)
  }

  return result.data as T
}
