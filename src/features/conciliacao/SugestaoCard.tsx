import { useState } from 'react'
import { ArrowLeftRightIcon, LayersIcon } from 'lucide-react'
import { MoneyText } from '@/components/MoneyText'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { formatCompetencia } from '@/lib/competencia'
import { formatarData, formatarPercentual } from '@/lib/formatos'
import type {
  LancamentoTemporarioResposta,
  RequisicaoConfirmacaoConciliacao,
  SugestaoConciliacao,
} from '@/features/conciliacao/api'

interface SugestaoCardProps {
  readonly sugestao: SugestaoConciliacao
  /** Lançamentos `Pendente` da competência, candidatos a grupo N:1. */
  readonly outrosPendentes: readonly LancamentoTemporarioResposta[]
  readonly confirmando: boolean
  readonly aoConfirmar: (requisicao: RequisicaoConfirmacaoConciliacao) => void
}

/**
 * Um par sugerido log ↔ transação.
 *
 * O card só coleta a decisão (quais lançamentos entram no grupo e a
 * justificativa); quem envia é a página, porque confirmar remove a sugestão da
 * lista e desmonta este componente (`docs/08-frontend.md` §5.2). Nenhum valor é
 * somado ou comparado aqui — score, componentes e diferença vêm da API (§9,
 * regra 2).
 */
export function SugestaoCard({
  sugestao,
  outrosPendentes,
  confirmando,
  aoConfirmar,
}: SugestaoCardProps) {
  const [justificativa, setJustificativa] = useState('')
  const [grupoAberto, setGrupoAberto] = useState(false)
  const [agrupados, setAgrupados] = useState<readonly string[]>([])

  const idBase = `sugestao-${sugestao.lancamentoId}`
  const lancamento = sugestao.lancamento
  const transacao = sugestao.transacao
  const candidatos = outrosPendentes.filter((item) => item.id !== sugestao.lancamentoId)
  const totalNoGrupo = 1 + agrupados.length

  function alternarAgrupado(id: string) {
    setAgrupados((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id],
    )
  }

  function confirmar() {
    const texto = justificativa.trim()

    aoConfirmar({
      lancamentoIds: [sugestao.lancamentoId, ...agrupados],
      transacaoId: sugestao.transacaoId,
      justificativa: texto === '' ? null : texto,
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="text-base">{lancamento.estabelecimento}</CardTitle>
            <CardDescription>
              Sugestão de conciliação em {formatCompetencia(sugestao.lancamento.competencia)}
            </CardDescription>
          </div>
          <Badge variant="outline">Score {formatarPercentual(sugestao.score)}</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1 rounded-lg border border-border p-3">
            <p className="text-xs font-medium text-muted-foreground">Lançamento registrado</p>
            <p className="text-sm font-medium">{lancamento.estabelecimento}</p>
            <p className="text-xs text-muted-foreground">{formatarData(lancamento.data)}</p>
            <div className="flex items-center justify-between gap-2 pt-1">
              <MoneyText value={Number(lancamento.valor)} />
              <StatusBadge status={lancamento.status} />
            </div>
          </div>

          <div className="space-y-1 rounded-lg border border-border p-3">
            <p className="text-xs font-medium text-muted-foreground">Transação da fatura</p>
            <p className="text-sm font-medium">{transacao.estabelecimento}</p>
            <p className="text-xs text-muted-foreground">
              {formatarData(transacao.dataCompra)} · {formatCompetencia(transacao.competencia)}
            </p>
            <div className="flex items-center justify-between gap-2 pt-1">
              <MoneyText value={Number(transacao.valor)} />
              <ArrowLeftRightIcon aria-hidden="true" className="size-4 text-muted-foreground" />
            </div>
          </div>
        </div>

        <ul className="flex flex-wrap gap-2" aria-label="Componentes do score">
          <li>
            <Badge variant="secondary">
              Valor {formatarPercentual(sugestao.componentes.exatidaoValor)}
            </Badge>
          </li>
          <li>
            <Badge variant="secondary">
              Texto {formatarPercentual(sugestao.componentes.similaridadeTexto)}
            </Badge>
          </li>
          <li>
            <Badge variant="secondary">
              Data {formatarPercentual(sugestao.componentes.proximidadeData)}
            </Badge>
          </li>
        </ul>

        <Separator />

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              {totalNoGrupo === 1
                ? '1 lançamento no grupo'
                : `${totalNoGrupo} lançamentos no grupo`}
            </p>
            {candidatos.length === 0 ? null : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-expanded={grupoAberto}
                onClick={() => setGrupoAberto((aberto) => !aberto)}
              >
                <LayersIcon aria-hidden="true" />
                {grupoAberto ? 'Ocultar lançamentos' : 'Agrupar outros lançamentos'}
              </Button>
            )}
          </div>

          {grupoAberto ? (
            <fieldset className="space-y-2">
              <legend className="text-sm text-muted-foreground">
                Marque apenas lançamentos que fazem parte da mesma compra.
              </legend>
              <ul className="space-y-1">
                {candidatos.map((candidato) => {
                  const idCampo = `${idBase}-grupo-${candidato.id}`

                  return (
                    <li key={candidato.id} className="flex items-center gap-2">
                      <input
                        id={idCampo}
                        type="checkbox"
                        className="size-4 rounded border-input"
                        checked={agrupados.includes(candidato.id)}
                        onChange={() => alternarAgrupado(candidato.id)}
                      />
                      <Label htmlFor={idCampo} className="flex-1 flex-wrap font-normal">
                        {formatarData(candidato.data)} · {candidato.estabelecimento}
                      </Label>
                      <MoneyText value={Number(candidato.valor)} />
                    </li>
                  )
                })}
              </ul>
            </fieldset>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor={`${idBase}-justificativa`}>Justificativa (opcional)</Label>
            <Textarea
              id={`${idBase}-justificativa`}
              rows={2}
              value={justificativa}
              onChange={(evento) => setJustificativa(evento.target.value)}
            />
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={confirmar} disabled={confirmando}>
              {confirmando ? 'Conciliando…' : 'Confirmar conciliação'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
