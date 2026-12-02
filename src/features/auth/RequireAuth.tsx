import { Loader2Icon } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/AuthProvider'

/**
 * Guarda de rota: sem usuário resolvido por `GET /api/eu`, manda para `/login`
 * preservando a rota de origem em `?redirect=`.
 */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'carregando') {
    return (
      <output
        className="flex min-h-svh items-center justify-center"
        aria-live="polite"
        data-testid="auth-loading"
      >
        <Loader2Icon aria-hidden="true" className="size-6 animate-spin text-muted-foreground" />
        <span className="sr-only">Carregando sessão</span>
      </output>
    )
  }

  if (status === 'anonimo') {
    const origem = `${location.pathname}${location.search}`
    return <Navigate to={`/login?redirect=${encodeURIComponent(origem)}`} replace />
  }

  return <Outlet />
}
