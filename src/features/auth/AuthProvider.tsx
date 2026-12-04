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
import { clearSession, setSessionToken } from '@/lib/api/session'
import { encerrarSessao, obterUsuarioAtual, type UsuarioAtual } from '@/features/auth/api'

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
 * Sessão da SPA (`docs/08-frontend.md` §5.3 e `ADR-004`).
 *
 * O JWT nunca vai para `localStorage`: no login a API grava um cookie `HttpOnly`
 * (`mgf_session`) e devolve o token em memória. Ao recarregar a página (`F5`),
 * `GET /api/eu` hidrata a sessão usando o cookie `HttpOnly`. Em `401` o cliente
 * descarta a sessão e este provider navega para `/login` preservando a origem.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [desconectado, setDesconectado] = useState(false)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    return onUnauthorized(() => {
      setDesconectado(true)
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
    enabled: !desconectado,
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
  })

  const status: AuthStatus = desconectado
    ? 'anonimo'
    : eu.data
      ? 'autenticado'
      : eu.isError
        ? 'anonimo'
        : 'carregando'

  const entrar = useCallback(
    (novoToken: string) => {
      setSessionToken(novoToken)
      setDesconectado(false)
      void queryClient.invalidateQueries({ queryKey: queryKeys.eu() })
    },
    [queryClient],
  )

  const sair = useCallback(() => {
    clearSession()
    setDesconectado(true)
    queryClient.clear()
    void encerrarSessao().catch(() => undefined)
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
