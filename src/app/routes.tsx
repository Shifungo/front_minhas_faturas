import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ConfiguracoesRoute } from '@/app/ConfiguracoesRoute'
import { ConsultorRoute } from '@/app/ConsultorRoute'
import { FluxoCaixaRoute } from '@/app/FluxoCaixaRoute'
import { HomePage } from '@/app/HomePage'
import { IngestaoRoute } from '@/app/IngestaoRoute'
import { LancamentosRoute } from '@/app/LancamentosRoute'
import { MesesRoute } from '@/app/MesesRoute'
import { NotFoundPage } from '@/app/NotFoundPage'
import { AppShell } from '@/app/layout/AppShell'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireAuth } from '@/features/auth/RequireAuth'

function RedirecionarComBusca({
  destino,
  aba,
  hash = '',
}: {
  readonly destino: string
  readonly aba?: string
  readonly hash?: string
}) {
  const localizacao = useLocation()
  const params = new URLSearchParams(localizacao.search)
  if (aba !== undefined && aba !== '') {
    params.set('aba', aba)
  }
  const busca = params.toString()
  const para = `${destino}${busca === '' ? '' : `?${busca}`}${hash}`

  return <Navigate to={para} replace />
}

/**
 * Rotas da SPA (consolidadas em 6 telas principais).
 *
 * `/login` fica fora da guarda; todo o resto exige sessão e é renderizado
 * dentro do `AppShell`. Rotas legadas redirecionam preservando `?competencia=`.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="meses" element={<MesesRoute />} />
          <Route path="ingestao" element={<IngestaoRoute />} />
          <Route path="lancamentos" element={<LancamentosRoute />} />
          <Route path="fluxo-caixa" element={<FluxoCaixaRoute />} />
          <Route path="consultor" element={<ConsultorRoute />} />
          <Route path="configuracoes" element={<ConfiguracoesRoute />} />

          {/* Redirecionamentos de rotas legadas */}
          <Route path="revisao" element={<RedirecionarComBusca destino="/meses" aba="revisao" />} />
          <Route
            path="transacoes"
            element={<RedirecionarComBusca destino="/meses" aba="transacoes" />}
          />
          <Route
            path="conciliacao"
            element={<RedirecionarComBusca destino="/meses" aba="conciliacao" />}
          />
          <Route
            path="compras"
            element={<RedirecionarComBusca destino="/lancamentos" aba="compras" />}
          />
          <Route path="alertas" element={<RedirecionarComBusca destino="/" hash="#alertas" />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
