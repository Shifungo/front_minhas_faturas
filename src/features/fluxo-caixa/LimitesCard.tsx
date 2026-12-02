import type { ReactNode } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MoneyText } from '@/components/MoneyText'
import { formatCompetencia } from '@/lib/competencia'
import { formatarPercentual } from '@/lib/formatos'
import { cn } from '@/lib/utils'
import type { RespostaLimites, StatusPacing } from '@/features/fluxo-caixa/api'

/**
 * Limites do gasto variável da competência (`docs/04-api.md` §4.7).
 *
 * Consumo e esperado chegam como frações já calculadas pelo backend; a tela
 * apenas formata. O pacing nunca é sinalizado só por cor: o selo carrega o
 * rótulo escrito (§9, regra 6).
 */

const PACING: Record<StatusPacing, { rotulo: string; classe: string }> = {
  Abaixo: { rotulo: 'Abaixo do esperado', classe: 'bg-emerald-600 text-white' },
  NoRitmo: { rotulo: 'No ritmo esperado', classe: 'bg-muted text-muted-foreground' },
  Acelerado: { rotulo: 'Acelerado', classe: 'bg-destructive text-white' },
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

interface LimitesCardProps {
  readonly limites: RespostaLimites
}

export function LimitesCard({ limites }: LimitesCardProps) {
  const pacing = PACING[limites.status]

  return (
    <Card data-testid="limites-card">
      <CardHeader className="gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">
            Limites de {formatCompetencia(limites.competencia)}
          </CardTitle>
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
              pacing.classe,
            )}
            data-testid="pacing-badge"
          >
            {pacing.rotulo}
          </span>
        </div>
        <CardDescription>
          Gasto variável do mês comparado ao orçamento e ao esperado para o dia atual.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Item rotulo="Orçamento variável">
            <MoneyText value={Number(limites.budgetVariavel)} />
          </Item>
          <Item rotulo="Gasto variável real">
            <MoneyText value={Number(limites.variavelReal)} />
          </Item>
          <Item rotulo="Consumo do orçamento">
            {formatarPercentual(limites.consumoPercentual)}
          </Item>
          <Item rotulo="Esperado até hoje">{formatarPercentual(limites.esperadoPercentual)}</Item>
          <Item rotulo="Limite por dia">
            <MoneyText value={Number(limites.limiteDia)} />
          </Item>
          <Item rotulo="Limite por semana">
            <MoneyText value={Number(limites.limiteSemana)} />
          </Item>
        </dl>
      </CardContent>
    </Card>
  )
}
