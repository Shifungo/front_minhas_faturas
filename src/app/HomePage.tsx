import { LayersIcon, ListTreeIcon, SparklesIcon, WalletCardsIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { KpiCard } from '@/components/KpiCard'
import { ErrorState } from '@/components/ErrorState'
import { CompetenciaPicker } from '@/app/layout/CompetenciaPicker'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useCompetencia } from '@/app/CompetenciaProvider'
import { useCatalogo } from '@/hooks/useCatalogo'
import { useAuth } from '@/features/auth/AuthProvider'
import { formatCompetencia } from '@/lib/competencia'

const ATALHOS = [
  { rota: '/ingestao', rotulo: 'Enviar faturas e extratos' },
  { rota: '/revisao', rotulo: 'Revisar a fila do mês' },
  { rota: '/lancamentos', rotulo: 'Registrar um lançamento' },
  { rota: '/conciliacao', rotulo: 'Conciliar o que chegou' },
  { rota: '/fluxo-caixa', rotulo: 'Projetar os próximos meses' },
  { rota: '/consultor', rotulo: 'Perguntar ao consultor' },
] as const

export function HomePage() {
  const { usuario } = useAuth()
  const { competencia } = useCompetencia()
  const catalogo = useCatalogo()

  const contas = catalogo.data?.contas ?? []
  const categorias = catalogo.data?.categorias ?? []
  const essenciais = categorias.filter((categoria) => categoria.essencial)

  const nome = usuario?.nome ?? usuario?.email ?? 'você'

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Visão geral</h1>
        <p className="text-sm text-muted-foreground">
          Bem-vindo, {nome}. Competência ativa:{' '}
          <strong className="font-medium text-foreground">
            {competencia === null ? 'automática (decidida pela API)' : formatCompetencia(competencia)}
          </strong>
          .
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          titulo="Contas monitoradas"
          valor={catalogo.isPending ? <Skeleton className="h-7 w-12" /> : contas.length}
          descricao="Contas e cartões do usuário autenticado."
          icone={<WalletCardsIcon className="size-4" />}
        />
        <KpiCard
          titulo="Categorias"
          valor={catalogo.isPending ? <Skeleton className="h-7 w-12" /> : categorias.length}
          descricao="Árvore de categorias disponível para classificar."
          icone={<ListTreeIcon className="size-4" />}
        />
        <KpiCard
          titulo="Categorias essenciais"
          valor={catalogo.isPending ? <Skeleton className="h-7 w-12" /> : essenciais.length}
          descricao="Marcadas para proteger o orçamento do mês."
          icone={<SparklesIcon className="size-4" />}
        />
      </div>

      {catalogo.isError ? (
        <ErrorState erro={catalogo.error} aoTentarNovamente={() => void catalogo.refetch()} />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Competência</CardTitle>
            <CardDescription>
              Todas as telas mensais leem <code>?competencia=AAAA-MM</code>. Sem escolha explícita, a
              API decide o mês efetivo — o cliente não faz nenhuma conta de calendário.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <CompetenciaPicker />
            <div className="flex flex-wrap gap-2">
              {competencia === null ? (
                <Badge variant="secondary">Automática</Badge>
              ) : (
                <Badge variant="secondary">{formatCompetencia(competencia)}</Badge>
              )}
              {usuario?.email ? <Badge variant="outline">{usuario.email}</Badge> : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <LayersIcon aria-hidden="true" className="size-4" />
              Atalhos do painel
            </CardTitle>
            <CardDescription>Rotas da Fase 7 já navegáveis no shell.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-1 sm:grid-cols-2">
              {ATALHOS.map(({ rota, rotulo }) => (
                <li key={rota}>
                  <Link
                    to={rota}
                    className="block rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {rotulo}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
