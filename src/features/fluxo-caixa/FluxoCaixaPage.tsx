import { useState } from 'react'
import { ErrorState } from '@/components/ErrorState'
import { KpiCard } from '@/components/KpiCard'
import { MoneyText } from '@/components/MoneyText'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCompetencia } from '@/lib/competencia'
import {
  HORIZONTE_PADRAO_MESES,
  HORIZONTES_DISPONIVEIS,
  type HorizonteMeses,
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
}

/**
 * Fluxo de caixa (`docs/08-frontend.md` §7).
 *
 * Reúne as três leituras prontas do backend: projeção do horizonte, limites do
 * gasto variável e relatório da competência. A projeção sempre parte da
 * competência corrente da API, então a tela avisa que o seletor da barra afeta
 * só limites e relatório. Sem `?competencia=` na URL a competência efetiva vem
 * de `/fluxo-caixa/limites` — o navegador nunca deduz o mês (§9, regra 8).
 */
export function FluxoCaixaPage({ competencia }: FluxoCaixaPageProps) {
  const [meses, setMeses] = useState<HorizonteMeses>(HORIZONTE_PADRAO_MESES)

  const projecao = useProjecao(competencia, meses)
  const limites = useLimites(competencia)
  const competenciaEfetiva = competencia ?? limites.data?.competencia ?? null
  const relatorio = useRelatorioCompetencia(competenciaEfetiva)

  function renderizarProjecao() {
    if (projecao.data === undefined) {
      return projecao.isError ? (
        <ErrorState erro={projecao.error} aoTentarNovamente={() => void projecao.refetch()} />
      ) : (
        <Skeleton className="h-64 w-full" />
      )
    }

    const saldoMinimo = Number(projecao.data.saldoMinimoProjetado)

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
