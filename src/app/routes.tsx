import { Route, Routes } from 'react-router-dom'
import { AlertasRoute } from '@/app/AlertasRoute'
import { ComprasRoute } from '@/app/ComprasRoute'
import { ConfiguracoesRoute } from '@/app/ConfiguracoesRoute'
import { ConsultorRoute } from '@/app/ConsultorRoute'
import { FluxoCaixaRoute } from '@/app/FluxoCaixaRoute'
import { HomePage } from '@/app/HomePage'
import { IngestaoRoute } from '@/app/IngestaoRoute'
import { NotFoundPage } from '@/app/NotFoundPage'
import { RevisaoRoute } from '@/app/RevisaoRoute'
import { AppShell } from '@/app/layout/AppShell'
import { ConciliacaoRoute } from '@/app/ConciliacaoRoute'
import { LancamentosRoute } from '@/app/LancamentosRoute'
import { TransacoesRoute } from '@/app/TransacoesRoute'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireAuth } from '@/features/auth/RequireAuth'

/**
 * Rotas da SPA (`docs/08-frontend.md` §7).
 *
 * `/login` fica fora da guarda; todo o resto exige sessão e é renderizado
 * dentro do `AppShell` (barra lateral, seletor de competência, `GET /api/eu`
 * como primeira chamada após autenticar).
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="ingestao" element={<IngestaoRoute />} />
          <Route path="revisao" element={<RevisaoRoute />} />
          <Route path="lancamentos" element={<LancamentosRoute />} />
          <Route path="conciliacao" element={<ConciliacaoRoute />} />
          <Route path="fluxo-caixa" element={<FluxoCaixaRoute />} />
          <Route path="compras" element={<ComprasRoute />} />
          <Route path="consultor" element={<ConsultorRoute />} />
          <Route path="transacoes" element={<TransacoesRoute />} />
          <Route path="alertas" element={<AlertasRoute />} />
          <Route path="configuracoes" element={<ConfiguracoesRoute />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
