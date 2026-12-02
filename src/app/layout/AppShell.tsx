import {
  ArrowLeftRightIcon,
  BellIcon,
  ClipboardCheckIcon,
  GitCompareArrowsIcon,
  LayoutDashboardIcon,
  ListIcon,
  LogOutIcon,
  MessageSquareIcon,
  SettingsIcon,
  ShoppingCartIcon,
  TrendingUpIcon,
  UploadIcon,
  WalletIcon,
} from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { CompetenciaPicker } from '@/app/layout/CompetenciaPicker'
import { useAuth } from '@/features/auth/AuthProvider'
import { cn } from '@/lib/utils'

interface ItemNavegacao {
  readonly rota: string
  readonly rotulo: string
  readonly Icone: typeof LayoutDashboardIcon
}

const NAVEGACAO: readonly ItemNavegacao[] = [
  { rota: '/', rotulo: 'Visão geral', Icone: LayoutDashboardIcon },
  { rota: '/ingestao', rotulo: 'Ingestão', Icone: UploadIcon },
  { rota: '/revisao', rotulo: 'Revisão', Icone: ClipboardCheckIcon },
  { rota: '/lancamentos', rotulo: 'Lançamentos', Icone: ListIcon },
  { rota: '/conciliacao', rotulo: 'Conciliação', Icone: GitCompareArrowsIcon },
  { rota: '/fluxo-caixa', rotulo: 'Fluxo de caixa', Icone: TrendingUpIcon },
  { rota: '/compras', rotulo: 'Compras', Icone: ShoppingCartIcon },
  { rota: '/consultor', rotulo: 'Consultor', Icone: MessageSquareIcon },
  { rota: '/transacoes', rotulo: 'Transações', Icone: ArrowLeftRightIcon },
  { rota: '/alertas', rotulo: 'Alertas', Icone: BellIcon },
  { rota: '/configuracoes', rotulo: 'Configurações', Icone: SettingsIcon },
]

function Marca() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <WalletIcon aria-hidden="true" className="size-6" />
      <span className="font-semibold tracking-tight">MetaGoal.Finance</span>
    </Link>
  )
}

export function AppShell() {
  const { usuario, sair } = useAuth()
  const identificacao = usuario?.nome ?? usuario?.email ?? 'Sessão ativa'

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:ring-2 focus:ring-ring"
      >
        Pular para o conteúdo
      </a>

      <aside className="hidden border-r bg-muted/30 lg:flex lg:min-h-svh lg:flex-col">
        <div className="flex h-14 items-center px-4">
          <Marca />
        </div>
        <Separator />
        <nav aria-label="Navegação principal" className="flex-1 space-y-1 p-3">
          {NAVEGACAO.map(({ rota, rotulo, Icone }) => (
            <NavLink
              key={rota}
              to={rota}
              end={rota === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-background font-medium text-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-background/60 hover:text-foreground',
                )
              }
            >
              <Icone aria-hidden="true" className="size-4" />
              {rotulo}
            </NavLink>
          ))}
        </nav>
        <Separator />
        <div className="space-y-2 p-3">
          <div className="px-1 text-xs">
            <p className="truncate font-medium text-foreground">{identificacao}</p>
            {usuario?.email ? (
              <p className="truncate text-muted-foreground">{usuario.email}</p>
            ) : null}
          </div>
          <Button variant="outline" size="sm" className="w-full" onClick={sair}>
            <LogOutIcon aria-hidden="true" />
            Sair
          </Button>
        </div>
      </aside>

      <div className="flex min-h-svh flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-background/80 px-4 py-3 backdrop-blur lg:h-14 lg:py-0">
          <div className="lg:hidden">
            <Marca />
          </div>
          <div className="hidden text-sm text-muted-foreground lg:block">
            Painel financeiro pessoal orientado a faturas
          </div>
          <div className="flex items-center gap-2">
            <CompetenciaPicker />
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={sair}
              aria-label="Sair"
            >
              <LogOutIcon aria-hidden="true" />
            </Button>
          </div>
        </header>

        <nav
          aria-label="Navegação principal"
          className="flex gap-1 overflow-x-auto border-b px-2 py-1 lg:hidden"
        >
          {NAVEGACAO.map(({ rota, rotulo, Icone }) => (
            <NavLink
              key={rota}
              to={rota}
              end={rota === '/'}
              className={({ isActive }) =>
                cn(
                  'flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-xs',
                  isActive
                    ? 'bg-muted font-medium text-foreground'
                    : 'text-muted-foreground hover:bg-muted/60',
                )
              }
            >
              <Icone aria-hidden="true" className="size-3.5" />
              {rotulo}
            </NavLink>
          ))}
        </nav>

        <main id="conteudo" className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
