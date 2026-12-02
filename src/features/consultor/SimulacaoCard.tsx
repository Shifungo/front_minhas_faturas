import type { ReactNode } from 'react'
import { RefreshCwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MoneyText } from '@/components/MoneyText'
import { StatusBadge } from '@/components/StatusBadge'
import { formatCompetencia } from '@/lib/competencia'
import { formatarPercentual } from '@/lib/formatos'
import type {
  AlternativaCompraResposta,
  RespostaSimulacaoCompra,
  TipoAlternativaCompra,
} from '@/features/consultor/api'

/**
 * Veredito da simulação de compra (`docs/04-api.md` §4.8).
 *
 * Todos os números (saldo mínimo, comprometimento da renda, alternativas) vêm
 * do `AvaliadorCompra`. O texto do parecer é explicativo e nunca substitui o
 * veredito determinístico (§9, regra 8).
 */

const ROTULO_ALTERNATIVA: Record<TipoAlternativaCompra, string> = {
  MenosParcelas: 'Menos parcelas',
  AdiarUmMes: 'Adiar um mês',
  ReduzirValor: 'Reduzir o valor',
}

interface ItemProps {
  readonly rotulo: string
  readonly children: ReactNode
}

function Item({ rotulo, children }: ItemProps) {
  return (
    <div className="space-y-1">
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd className="text-sm font-medium tabular-nums">{children}</dd>
    </div>
  )
}

function Alternativa({ alternativa }: { readonly alternativa: AlternativaCompraResposta }) {
  return (
    <li className="space-y-2 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">
          {ROTULO_ALTERNATIVA[alternativa.tipo] ?? alternativa.tipo}
        </span>
        <StatusBadge status={alternativa.veredito} />
      </div>
      <dl className="grid gap-2 sm:grid-cols-2">
        <Item rotulo="Valor total">
          <MoneyText value={Number(alternativa.valorTotal)} />
        </Item>
        <Item rotulo="Parcelas">{Number(alternativa.numParcelas)}</Item>
        <Item rotulo="Primeira parcela">
          {formatCompetencia(alternativa.competenciaInicio)}
        </Item>
        <Item rotulo="Saldo mínimo projetado">
          <MoneyText value={Number(alternativa.saldoMinimoProjetado)} />
        </Item>
        <Item rotulo="Comprometimento da renda">
          {formatarPercentual(alternativa.comprometimentoRenda)}
        </Item>
      </dl>
    </li>
  )
}

interface SimulacaoCardProps {
  readonly simulacao: RespostaSimulacaoCompra
  readonly reproduzindo: boolean
  readonly aoReproduzir: () => void
}

export function SimulacaoCard({ simulacao, reproduzindo, aoReproduzir }: SimulacaoCardProps) {
  const saldoMinimo = Number(simulacao.saldoMinimoProjetado)

  return (
    <Card data-testid="simulacao-card">
      <CardHeader className="gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">Veredito da simulação</CardTitle>
          <div data-testid="simulacao-veredito">
            <StatusBadge status={simulacao.veredito} />
          </div>
        </div>
        <CardDescription>
          Calculado a partir das premissas gravadas nesta simulação. Reproduzir o veredito relê a
          simulação salva sem chamar a IA de novo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid gap-3 sm:grid-cols-3">
          <Item rotulo="Saldo mínimo projetado">
            <MoneyText value={saldoMinimo} tone={saldoMinimo < 0 ? 'negative' : 'neutral'} />
          </Item>
          <Item rotulo="Comprometimento da renda">
            {formatarPercentual(simulacao.comprometimentoRenda)}
          </Item>
          <Item rotulo="Meses críticos">
            {simulacao.mesesCriticos.length === 0
              ? 'Nenhum mês crítico'
              : simulacao.mesesCriticos.map((mes) => formatCompetencia(mes)).join(', ')}
          </Item>
        </dl>

        <div className="space-y-1">
          <h3 className="text-sm font-semibold">Parecer</h3>
          <p className="text-sm text-muted-foreground" data-testid="simulacao-parecer">
            {simulacao.parecer}
          </p>
        </div>

        {simulacao.alternativas.length > 0 ? (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Alternativas simuladas pelo motor</h3>
            <ul className="space-y-2" data-testid="simulacao-alternativas">
              {simulacao.alternativas.map((alternativa) => (
                <Alternativa
                  key={`${alternativa.tipo}-${alternativa.competenciaInicio}-${alternativa.numParcelas}`}
                  alternativa={alternativa}
                />
              ))}
            </ul>
          </div>
        ) : null}

        {simulacao.fontes.length > 0 ? (
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">Fontes consultadas</h3>
            <ul className="list-inside list-disc text-xs text-muted-foreground">
              {simulacao.fontes.map((fonte) => (
                <li key={fonte}>{fonte}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <Button type="button" variant="outline" size="sm" onClick={aoReproduzir} disabled={reproduzindo}>
          <RefreshCwIcon aria-hidden="true" />
          {reproduzindo ? 'Reproduzindo…' : 'Reproduzir veredito'}
        </Button>
      </CardContent>
    </Card>
  )
}
