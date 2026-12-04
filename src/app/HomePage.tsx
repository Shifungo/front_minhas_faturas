import {
  BellIcon,
  ClipboardCheckIcon,
  FileWarningIcon,
  LayersIcon,
  TrendingUpIcon,
  WalletIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCompetencia } from '@/app/CompetenciaProvider'
import { useTitular } from '@/app/TitularProvider'
import { ErrorState } from '@/components/ErrorState'
import { KpiCard } from '@/components/KpiCard'
import { MoneyText } from '@/components/MoneyText'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertasPage } from '@/features/alertas/AlertasPage'
import { useAlertas } from '@/features/alertas/queries'
import { useAuth } from '@/features/auth/AuthProvider'
import { useLimites } from '@/features/fluxo-caixa/queries'
import { useCobertura } from '@/features/ingestao/queries'
import { useFilaRevisao } from '@/features/revisao/queries'
import { useCatalogo } from '@/hooks/useCatalogo'
import { formatCompetencia } from '@/lib/competencia'

const ATALHOS = [
  { rota: '/meses', rotulo: 'Analisar mês a mês e documentos' },
  { rota: '/meses?aba=revisao', rotulo: 'Revisar a fila do mês' },
  { rota: '/ingestao', rotulo: 'Enviar faturas e extratos' },
  { rota: '/meses?aba=conciliacao', rotulo: 'Conciliar o que chegou' },
  { rota: '/lancamentos', rotulo: 'Registrar um lançamento' },
  { rota: '/fluxo-caixa', rotulo: 'Projetar os próximos meses' },
  { rota: '/consultor', rotulo: 'Perguntar ao consultor' },
] as const

const ROTULO_PACING: Record<string, string> = {
  Abaixo: 'Abaixo do ritmo',
  NoRitmo: 'No ritmo',
  Acelerado: 'Acima do ritmo',
}

/**
 * Visão geral financeira (`/`).
 *
 * Alimentada exclusivamente pela API (`AD-4`) para a competência e o titular
 * selecionados: limites/pacing do mês, cobertura de documentos, pendências na
 * fila de revisão e gestão completa de alertas. Falha em um bloco não derruba
 * os demais.
 */
export function HomePage() {
  const { usuario } = useAuth()
  const { competencia } = useCompetencia()
  const { titularId } = useTitular()
  const catalogo = useCatalogo()

  const limites = useLimites(competencia, titularId)
  const cobertura = useCobertura(competencia)
  const revisao = useFilaRevisao(competencia)
  const alertasAbertos = useAlertas({
    competencia: competencia ?? undefined,
    situacao: 'aberto',
  })

  const nome = usuario?.nome ?? usuario?.email ?? 'você'
  const titularSelecionado = (catalogo.data?.titulares ?? []).find((t) => t.id === titularId)
  const rotuloTitular = titularSelecionado?.nome ?? 'Todos (consolidado)'
  const competenciaExibida =
    competencia !== null
      ? formatCompetencia(competencia)
      : limites.data?.competencia
        ? formatCompetencia(limites.data.competencia)
        : 'automática (decidida pela API)'

  const faltantes = cobertura.data?.faltantes ?? []
  const esperados = cobertura.data?.esperados ?? []
  const totalRevisao = Number(revisao.data?.total ?? 0)
  const totalAlertasAbertos = Number(alertasAbertos.data?.total ?? 0)

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Visão geral</h1>
          <p className="text-sm text-muted-foreground">
            Bem-vindo, {nome}. Competência:{' '}
            <strong className="font-medium text-foreground">{competenciaExibida}</strong> · Titular:{' '}
            <strong className="font-medium text-foreground">{rotuloTitular}</strong>.
          </p>
        </div>
        {limites.data ? (
          <Badge variant={limites.data.status === 'Acelerado' ? 'destructive' : 'secondary'}>
            {ROTULO_PACING[limites.data.status] ?? limites.data.status}
          </Badge>
        ) : null}
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {limites.isError ? (
          <ErrorState erro={limites.error} aoTentarNovamente={() => void limites.refetch()} />
        ) : (
          <>
            <KpiCard
              titulo="Limite diário"
              valor={
                limites.isPending ? (
                  <Skeleton className="h-7 w-24" />
                ) : (
                  <MoneyText value={Number(limites.data.limiteDia)} />
                )
              }
              descricao={
                limites.data ? (
                  <>
                    Semana: <MoneyText value={Number(limites.data.limiteSemana)} />
                  </>
                ) : (
                  'Calculado pelo motor de fluxo de caixa.'
                )
              }
              icone={<WalletIcon className="size-4" />}
            />

            <KpiCard
              titulo="Variável realizado"
              valor={
                limites.isPending ? (
                  <Skeleton className="h-7 w-24" />
                ) : (
                  <MoneyText value={Number(limites.data.variavelReal)} />
                )
              }
              descricao={
                limites.data ? (
                  <>
                    Orçamento: <MoneyText value={Number(limites.data.budgetVariavel)} />
                  </>
                ) : (
                  'Gasto variável no mês.'
                )
              }
              icone={<TrendingUpIcon className="size-4" />}
            />
          </>
        )}

        {cobertura.isError ? (
          <ErrorState erro={cobertura.error} aoTentarNovamente={() => void cobertura.refetch()} />
        ) : (
          <KpiCard
            titulo="Documentos faltantes"
            valor={
              cobertura.isPending ? (
                <Skeleton className="h-7 w-12" />
              ) : (
                `${faltantes.length} / ${esperados.length}`
              )
            }
            descricao={
              <Link to="/meses" className="underline underline-offset-4">
                Abrir mês a mês e documentos
              </Link>
            }
            icone={<FileWarningIcon className="size-4" />}
          />
        )}

        {revisao.isError ? (
          <ErrorState erro={revisao.error} aoTentarNovamente={() => void revisao.refetch()} />
        ) : (
          <KpiCard
            titulo="Fila de revisão"
            valor={revisao.isPending ? <Skeleton className="h-7 w-12" /> : totalRevisao}
            descricao={
              <Link to="/meses?aba=revisao" className="underline underline-offset-4">
                Revisar transações pendentes
              </Link>
            }
            icone={<ClipboardCheckIcon className="size-4" />}
          />
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <LayersIcon aria-hidden="true" className="size-4" />
            Atalhos rápidos
          </CardTitle>
          <CardDescription>
            Acesse diretamente as rotinas diárias e mensais do painel.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-4">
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

      <Card id="alertas">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BellIcon aria-hidden="true" className="size-4" />
            Alertas ({alertasAbertos.isPending ? '…' : `${totalAlertasAbertos} aberto(s)`})
          </CardTitle>
          <CardDescription>
            Divergências de fatura, documentos ausentes, vencimentos e avisos gerados pela API.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertasPage competencia={competencia} embutida />
        </CardContent>
      </Card>
    </section>
  )
}
