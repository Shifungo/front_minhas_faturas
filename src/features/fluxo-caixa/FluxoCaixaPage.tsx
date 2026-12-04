import { useState, type ReactNode } from 'react'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'
import { ErrorState } from '@/components/ErrorState'
import { KpiCard } from '@/components/KpiCard'
import { MoneyText } from '@/components/MoneyText'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCompetencia } from '@/lib/competencia'
import {
  HORIZONTE_PADRAO_MESES,
  HORIZONTES_DISPONIVEIS,
  type HorizonteMeses,
  type ProjecaoTitularResposta,
} from '@/features/fluxo-caixa/api'
import { LimitesCard } from '@/features/fluxo-caixa/LimitesCard'
import { ProjecaoChart } from '@/features/fluxo-caixa/ProjecaoChart'
import { RelatorioCard } from '@/features/fluxo-caixa/RelatorioCard'
import {
  useLimites,
  useProjecao,
  useRelatorioCompetencia,
} from '@/features/fluxo-caixa/queries'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

const ROTULO_HORIZONTE: Record<HorizonteMeses, string> = {
  6: '6 meses',
  12: '12 meses',
  24: '24 meses',
}

interface FluxoCaixaPageProps {
  readonly competencia: string | null
  readonly titularId?: string | null
  readonly seletorTitular?: ReactNode
}

const COLUNAS_POR_TITULAR: readonly ColunaDataTable<ProjecaoTitularResposta>[] = [
  {
    id: 'titular',
    cabecalho: 'Titular',
    ordenarPor: (item) => item.nome,
    celula: (item) => (
      <div className="flex items-center gap-2">
        <span className="font-medium">{item.nome}</span>
        {item.ehProprio ? <Badge variant="secondary">Principal</Badge> : null}
      </div>
    ),
  },
  {
    id: 'receitas',
    cabecalho: 'Receitas',
    alinhamento: 'right',
    ordenarPor: (item) => Number(item.competencias[0]?.receitas ?? 0),
    celula: (item) => <MoneyText value={Number(item.competencias[0]?.receitas ?? 0)} />,
  },
  {
    id: 'fixas',
    cabecalho: 'Fixas',
    alinhamento: 'right',
    ordenarPor: (item) => Number(item.competencias[0]?.fixas ?? 0),
    celula: (item) => <MoneyText value={Number(item.competencias[0]?.fixas ?? 0)} />,
  },
  {
    id: 'parcelas',
    cabecalho: 'Parcelas',
    alinhamento: 'right',
    ordenarPor: (item) => Number(item.competencias[0]?.parcelas ?? 0),
    celula: (item) => <MoneyText value={Number(item.competencias[0]?.parcelas ?? 0)} />,
  },
  {
    id: 'meta',
    cabecalho: 'Meta',
    alinhamento: 'right',
    ordenarPor: (item) => Number(item.competencias[0]?.meta ?? 0),
    celula: (item) => <MoneyText value={Number(item.competencias[0]?.meta ?? 0)} />,
  },
  {
    id: 'saldoMinimo',
    cabecalho: 'Saldo mínimo',
    alinhamento: 'right',
    ordenarPor: (item) => Number(item.saldoMinimoProjetado),
    celula: (item) => {
      const saldoMinimo = Number(item.saldoMinimoProjetado)
      return <MoneyText value={saldoMinimo} tone={saldoMinimo < 0 ? 'negative' : 'neutral'} />
    },
  },
]

function ResumoPorTitularCard({ itens }: { readonly itens: readonly ProjecaoTitularResposta[] }) {
  if (itens.length === 0) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Detalhamento por titular</CardTitle>
        <CardDescription>
          Totais da primeira competência do horizonte e menor saldo acumulado por titular (calculados
          pela API).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          dados={itens}
          colunas={COLUNAS_POR_TITULAR}
          chaveLinha={(item) => item.titularId}
        />
      </CardContent>
    </Card>
  )
}

/**
 * Fluxo de caixa (`docs/08-frontend.md` §7 e `AD-10`).
 *
 * Reúne as três leituras prontas do backend: projeção do horizonte, limites do
 * gasto variável e relatório da competência. O seletor global de titular filtra
 * as três consultas; no modo consolidado (`titularId = null`), exibe também o
 * detalhamento `porTitular[]` devolvido pela API.
 */
export function FluxoCaixaPage({
  competencia,
  titularId = null,
  seletorTitular = null,
}: FluxoCaixaPageProps) {
  const [meses, setMeses] = useState<HorizonteMeses>(HORIZONTE_PADRAO_MESES)

  const projecao = useProjecao(competencia, meses, titularId)
  const limites = useLimites(competencia, titularId)
  const competenciaEfetiva = competencia ?? limites.data?.competencia ?? null
  const relatorio = useRelatorioCompetencia(competenciaEfetiva, titularId)

  function renderizarProjecao() {
    if (projecao.data === undefined) {
      return projecao.isError ? (
        <ErrorState erro={projecao.error} aoTentarNovamente={() => void projecao.refetch()} />
      ) : (
        <Skeleton className="h-64 w-full" />
      )
    }

    const saldoMinimo = Number(projecao.data.saldoMinimoProjetado)
    const porTitular = projecao.data.porTitular ?? []

    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <KpiCard
            titulo="Saldo mínimo projetado"
            valor={<MoneyText value={saldoMinimo} tone={saldoMinimo < 0 ? 'negative' : 'neutral'} />}
            descricao="Menor saldo acumulado dentro do horizonte."
          />
          <KpiCard
            titulo="Competência do mínimo"
            valor={formatCompetencia(projecao.data.competenciaDoMinimo)}
            descricao="Mês em que o saldo acumulado atinge o menor valor."
          />
        </div>
        <ProjecaoChart projecao={projecao.data} />
        {titularId === null && porTitular.length > 0 ? (
          <ResumoPorTitularCard itens={porTitular} />
        ) : null}
      </div>
    )
  }

  function renderizarLimites() {
    if (limites.data === undefined) {
      return limites.isError ? (
        <ErrorState erro={limites.error} aoTentarNovamente={() => void limites.refetch()} />
      ) : (
        <Skeleton className="h-40 w-full" />
      )
    }

    return <LimitesCard limites={limites.data} />
  }

  function renderizarRelatorio() {
    if (limites.isError) {
      return (
        <ErrorState
          erro={limites.error}
          titulo="Não foi possível determinar a competência do relatório"
          aoTentarNovamente={() => void limites.refetch()}
        />
      )
    }

    if (relatorio.data === undefined) {
      return relatorio.isError ? (
        <ErrorState erro={relatorio.error} aoTentarNovamente={() => void relatorio.refetch()} />
      ) : (
        <Skeleton className="h-64 w-full" />
      )
    }

    return <RelatorioCard relatorio={relatorio.data} />
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Fluxo de caixa</h1>
        <p className="text-sm text-muted-foreground">
          Projeção a partir da competência corrente da API, limites de gasto de{' '}
          {competencia === null ? 'a competência corrente' : formatCompetencia(competencia)} e o
          relatório consolidado. O seletor da barra afeta os limites e o relatório; a projeção
          sempre começa no mês corrente.
        </p>
      </header>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">Projeção</h2>
            <p className="text-xs text-muted-foreground">
              Série gerada pelo backend a partir das receitas, despesas fixas, parcelas, meta e
              reserva.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            {seletorTitular}
            <div className="w-40 space-y-1.5">
              <Label htmlFor="horizonte">Horizonte</Label>
              <select
                id="horizonte"
                className={CLASSE_SELECT}
                value={meses}
                onChange={(evento) => setMeses(Number(evento.target.value) as HorizonteMeses)}
              >
                {HORIZONTES_DISPONIVEIS.map((opcao) => (
                  <option key={opcao} value={opcao}>
                    {ROTULO_HORIZONTE[opcao]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <output data-testid="fluxo-caixa-total" aria-live="polite" className="block text-sm">
          {projecao.data === undefined
            ? 'Carregando…'
            : `${Number(projecao.data.horizonteMeses)} competências projetadas`}
        </output>

        {renderizarProjecao()}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Limites do gasto variável</h2>
        {renderizarLimites()}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Relatório da competência</h2>
        {renderizarRelatorio()}
      </section>
    </div>
  )
}
