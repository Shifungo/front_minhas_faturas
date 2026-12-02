import { EmptyState } from '@/components/EmptyState'
import { MoneyText } from '@/components/MoneyText'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCompetencia } from '@/lib/competencia'
import { formatarPercentual } from '@/lib/formatos'
import type {
  CompetenciaProjetadaResposta,
  ComparativoResposta,
  RespostaRelatorioCompetencia,
} from '@/features/fluxo-caixa/api'

/**
 * Relatório da competência (`GET /api/relatorios/competencias/{competencia}`).
 *
 * Receitas, despesas, totais por categoria e por conta e o bloco de projeção
 * vêm todos calculados. A tela só apresenta; nenhuma soma é feita aqui
 * (`docs/08-frontend.md` §9, regra 2). O bloco de projeção é o mesmo de
 * `/fluxo-caixa/projecao` para o mês (AD-4), então relatório e projeção nunca
 * discordam.
 */

const CLASSE_SINAL =
  'inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground'

function Comparativo({ comparativo }: { readonly comparativo: ComparativoResposta }) {
  return (
    <p className="text-sm text-muted-foreground">
      Mês anterior ({formatCompetencia(comparativo.competencia)}): receitas{' '}
      <MoneyText value={Number(comparativo.receitas)} />, despesas{' '}
      <MoneyText value={Number(comparativo.despesas)} />.{' '}
      {comparativo.variacaoPercentual === null
        ? 'Sem base de comparação percentual.'
        : `Variação em relação ao mês anterior: ${formatarPercentual(comparativo.variacaoPercentual)}.`}
    </p>
  )
}

function SinalProjecao({ projecao }: { readonly projecao: CompetenciaProjetadaResposta }) {
  if (!projecao.mesCritico && !projecao.baseParcial) {
    return null
  }

  return (
    <div className="flex flex-wrap gap-2" data-testid="relatorio-projecao-sinal">
      {projecao.mesCritico ? <span className={CLASSE_SINAL}>Mês crítico</span> : null}
      {projecao.baseParcial ? <span className={CLASSE_SINAL}>Base parcial</span> : null}
    </div>
  )
}

interface ListaTotaisProps {
  readonly titulo: string
  readonly itens: readonly {
    readonly chave: string
    readonly nome: string
    readonly detalhe: string | null
    readonly total: number | string
  }[]
}

function ListaTotais({ titulo, itens }: ListaTotaisProps) {
  if (itens.length === 0) {
    return (
      <div className="space-y-2">
        <h3 className="text-sm font-medium">{titulo}</h3>
        <p className="text-sm text-muted-foreground">Nenhum total nesta competência.</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">{titulo}</h3>
      <ul className="divide-y">
        {itens.map((item) => (
          <li key={item.chave} className="flex items-center justify-between gap-2 py-1.5 text-sm">
            <span className="flex flex-wrap items-center gap-2">
              {item.nome}
              {item.detalhe ? (
                <span className={CLASSE_SINAL}>{item.detalhe}</span>
              ) : null}
            </span>
            <MoneyText value={Number(item.total)} />
          </li>
        ))}
      </ul>
    </div>
  )
}

interface RelatorioCardProps {
  readonly relatorio: RespostaRelatorioCompetencia
}

export function RelatorioCard({ relatorio }: RelatorioCardProps) {
  const semMovimento = relatorio.porCategoria.length === 0 && relatorio.porConta.length === 0

  return (
    <Card data-testid="relatorio-card">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">
          Relatório de {formatCompetencia(relatorio.competencia)}
        </CardTitle>
        <CardDescription>
          Totais consolidados pelo backend a partir das transações já classificadas.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <dl className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">Receitas</dt>
            <dd className="text-sm font-medium">
              <MoneyText value={Number(relatorio.receitas)} tone="positive" />
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">Despesas</dt>
            <dd className="text-sm font-medium">
              <MoneyText value={Number(relatorio.despesas)} tone="negative" />
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">Saldo do mês (projeção)</dt>
            <dd className="text-sm font-medium">
              <MoneyText
                value={Number(relatorio.projecao.saldoProjetado)}
                tone={Number(relatorio.projecao.saldoProjetado) < 0 ? 'negative' : 'neutral'}
              />
            </dd>
          </div>
        </dl>

        {relatorio.mesAnterior ? (
          <Comparativo comparativo={relatorio.mesAnterior} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Sem mês anterior para comparar nesta competência.
          </p>
        )}

        <SinalProjecao projecao={relatorio.projecao} />

        {semMovimento ? (
          <EmptyState
            titulo="Sem movimento classificado nesta competência"
            descricao="Assim que houver transações classificadas, os totais por categoria e por conta aparecem aqui."
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <ListaTotais
              titulo="Por categoria"
              itens={relatorio.porCategoria.map((categoria) => ({
                chave: categoria.categoriaId,
                nome: categoria.nome,
                detalhe: categoria.tipo,
                total: categoria.total,
              }))}
            />
            <ListaTotais
              titulo="Por conta"
              itens={relatorio.porConta.map((conta) => ({
                chave: conta.contaId,
                nome: conta.nome,
                detalhe: null,
                total: conta.total,
              }))}
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
