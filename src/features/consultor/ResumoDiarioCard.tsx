import type { ReactNode } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MoneyText } from '@/components/MoneyText'
import { StatusBadge } from '@/components/StatusBadge'
import { formatCompetencia } from '@/lib/competencia'
import { formatarPercentual } from '@/lib/formatos'
import type { RespostaResumoDiario, TipoAlerta } from '@/features/consultor/api'

/**
 * Resumo diário (`docs/04-api.md` §4.8).
 *
 * É a versão determinística do painel: alertas abertos, limites da competência
 * corrente e pendências de revisão chegam prontos do backend. A tela só formata
 * e nunca recalcula pacing, orçamento ou agregações (§9, regra 8).
 */

const ROTULO_ALERTA: Record<TipoAlerta, string> = {
  DocumentoAusente: 'Documento ausente',
  DivergenciaFatura: 'Divergência de fatura',
  PacingAcelerado: 'Pacing acelerado',
  ParcelaNaoEncontrada: 'Parcela não encontrada',
  LancamentoNaoLocalizado: 'Lançamento não localizado',
  ReservaRisco: 'Reserva em risco',
  OrcamentoEstourado: 'Orçamento estourado',
  RecorrenciaAusente: 'Recorrência ausente',
  RecorrenciaValorAlterado: 'Valor alterado em fixa',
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

interface ResumoDiarioCardProps {
  readonly resumo: RespostaResumoDiario
}

export function ResumoDiarioCard({ resumo }: ResumoDiarioCardProps) {
  const pendencias = Number(resumo.pendenciasRevisao)
  const limites = resumo.limites

  return (
    <Card data-testid="resumo-diario-card">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">
          Resumo diário de {formatCompetencia(resumo.competencia)}
        </CardTitle>
        <CardDescription>
          Alertas em aberto, limites do gasto variável e pendências de revisão da competência
          corrente. Todos os números vêm calculados pela API.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-sm" data-testid="resumo-diario-pendencias">
          {pendencias === 0
            ? 'Nenhuma pendência de revisão.'
            : `${pendencias} ${pendencias === 1 ? 'pendência' : 'pendências'} de revisão.`}
        </p>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Limites do gasto variável</h3>
          {limites === null ? (
            <p className="text-sm text-muted-foreground" data-testid="resumo-sem-limites">
              Sem orçamento variável definido para esta competência.
            </p>
          ) : (
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Item rotulo="Orçamento variável">
                <MoneyText value={Number(limites.budgetVariavel)} />
              </Item>
              <Item rotulo="Gasto variável real">
                <MoneyText value={Number(limites.variavelReal)} />
              </Item>
              <Item rotulo="Consumo do orçamento">
                {formatarPercentual(limites.consumoPercentual)}
              </Item>
              <Item rotulo="Esperado até hoje">
                {formatarPercentual(limites.esperadoPercentual)}
              </Item>
              <Item rotulo="Limite por dia">
                <MoneyText value={Number(limites.limiteDia)} />
              </Item>
              <Item rotulo="Limite por semana">
                <MoneyText value={Number(limites.limiteSemana)} />
              </Item>
              <Item rotulo="Pacing">
                <StatusBadge status={limites.status} />
              </Item>
            </dl>
          )}
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Alertas em aberto</h3>
          {resumo.alertas.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="resumo-sem-alertas">
              Nenhum alerta em aberto.
            </p>
          ) : (
            <ul className="space-y-2" data-testid="resumo-alertas">
              {resumo.alertas.map((alerta) => (
                <li key={alerta.id} className="space-y-1 rounded-lg border border-border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={alerta.severidade} />
                    <span className="text-sm font-medium">
                      {ROTULO_ALERTA[alerta.tipo] ?? alerta.tipo}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatCompetencia(alerta.competencia)}
                    </span>
                  </div>
                  <p className="text-sm">{alerta.mensagem}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </CardContent>
    </Card>
  )
}
