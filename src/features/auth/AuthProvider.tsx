import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { onUnauthorized } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import { clearSession, getSessionToken, setSessionToken } from '@/lib/api/session'
import { obterUsuarioAtual, type UsuarioAtual } from '@/features/auth/api'

export type AuthStatus = 'carregando' | 'autenticado' | 'anonimo'

export interface AuthContextValue {
  readonly status: AuthStatus
  readonly usuario: UsuarioAtual | null
  /** Guarda o token em memória e dispara `GET /api/eu`. */
  readonly entrar: (token: string) => void
  readonly sair: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

/**
 * Sessão da SPA (`docs/08-frontend.md` §5.3).
 *
 * O token vive apenas em memória; `GET /api/eu` é a primeira chamada após
 * autenticar e define o usuário. Em `401` o cliente descarta a sessão e este
 * provider navega para `/login` preservando a rota de origem.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getSessionToken())
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    return onUnauthorized(() => {
      setToken(null)
      queryClient.removeQueries({ queryKey: queryKeys.eu() })

      if (location.pathname === '/login') {
        return
      }

      const origem = `${location.pathname}${location.search}`
      navigate(`/login?redirect=${encodeURIComponent(origem)}`, { replace: true })
    })
  }, [location.pathname, location.search, navigate, queryClient])

  const eu = useQuery({
    queryKey: queryKeys.eu(),
    queryFn: obterUsuarioAtual,
    enabled: token !== null,
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
  })

  const status: AuthStatus =
    token === null ? 'anonimo' : eu.data ? 'autenticado' : eu.isError ? 'anonimo' : 'carregando'

  const entrar = useCallback(
    (novoToken: string) => {
      setSessionToken(novoToken)
      setToken(getSessionToken())
      void queryClient.invalidateQueries({ queryKey: queryKeys.eu() })
    },
    [queryClient],
  )

  const sair = useCallback(() => {
    clearSession()
    setToken(null)
    queryClient.clear()
    navigate('/login', { replace: true })
  }, [navigate, queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({ status, usuario: eu.data ?? null, entrar, sair }),
    [status, eu.data, entrar, sair],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const contexto = useContext(AuthContext)
  if (!contexto) {
    throw new Error('useAuth precisa estar dentro de <AuthProvider>.')
  }

  return contexto
}
