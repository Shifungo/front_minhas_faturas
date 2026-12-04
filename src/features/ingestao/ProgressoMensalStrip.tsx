import { CalendarRangeIcon } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { StatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useResumoCompetencias } from '@/features/ingestao/queries'
import { formatCompetencia } from '@/lib/competencia'
import { formatarPercentual } from '@/lib/formatos'
import { cn } from '@/lib/utils'

interface ProgressoMensalStripProps {
  readonly competenciaAtiva: string | null
  readonly aoSelecionarCompetencia: (competencia: string) => void
}

/**
 * Faixa de progresso mês a mês (`GET /api/documentos/competencias`).
 *
 * Exibe todas as competências com atividade ou cobertura calculadas pelo
 * backend: cobertura %, documentos, divergências, revisão pendente e alertas
 * abertos, permitindo alternar entre meses com um clique.
 */
export function ProgressoMensalStrip({
  competenciaAtiva,
  aoSelecionarCompetencia,
}: ProgressoMensalStripProps) {
  const consulta = useResumoCompetencias(12)

  if (consulta.isPending) {
    return <Skeleton className="h-36 w-full" />
  }

  if (consulta.isError) {
    return (
      <ErrorState
        titulo="Não foi possível carregar o progresso mês a mês"
        erro={consulta.error}
        aoTentarNovamente={() => void consulta.refetch()}
      />
    )
  }

  const dados = consulta.data
  const competenciaReferencia = competenciaAtiva ?? dados.competenciaAtual

  return (
    <Card data-testid="progresso-mensal-strip">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarRangeIcon aria-hidden="true" className="size-4" />
          Progresso mês a mês
        </CardTitle>
        <CardDescription>
          Clique em um mês para inspecionar documentos vinculados, pendências de revisão e
          transações.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {dados.itens.length === 0 ? (
          <EmptyState
            titulo="Nenhuma competência registrada"
            descricao="Envie uma fatura ou extrato para iniciar o acompanhamento mensal."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {dados.itens.map((item) => {
              const selecionada = item.competencia === competenciaReferencia
              const qtdDocs = Number(item.qtdDocumentos)
              const qtdDivergentes = Number(item.qtdDocumentosDivergentes)
              const qtdRevisao = Number(item.qtdRevisaoPendente)
              const qtdAlertas = Number(item.qtdAlertasAbertos)
              const qtdIgnoradas = Number(item.qtdTransacoesIgnoradas ?? 0)
              const recebidas = Number(item.contasRecebidas)
              const esperadas = Number(item.contasEsperadas)

              return (
                <button
                  key={item.competencia}
                  type="button"
                  aria-current={selecionada ? 'true' : undefined}
                  data-testid={`mes-card-${item.competencia}`}
                  onClick={() => aoSelecionarCompetencia(item.competencia)}
                  className={cn(
                    'flex flex-col gap-2 rounded-lg border p-3 text-left transition-colors',
                    selecionada
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/30'
                      : 'border-border bg-card hover:bg-muted/50',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {formatCompetencia(item.competencia)}
                    </span>
                    <StatusBadge status={item.statusMes} />
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Cobertura: <strong className="text-foreground">{formatarPercentual(item.cobertura)}</strong>
                    </span>
                    <span>
                      {recebidas}/{esperadas} contas
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <Badge variant="outline">
                      {qtdDocs} {qtdDocs === 1 ? 'doc' : 'docs'}
                    </Badge>
                    {qtdRevisao > 0 ? (
                      <Badge variant="secondary">{qtdRevisao} para revisar</Badge>
                    ) : null}
                    {qtdDivergentes > 0 ? (
                      <Badge variant="destructive">{qtdDivergentes} divergente(s)</Badge>
                    ) : null}
                    {qtdAlertas > 0 ? (
                      <Badge variant="destructive">{qtdAlertas} alerta(s)</Badge>
                    ) : null}
                    {qtdIgnoradas > 0 ? (
                      <Badge variant="outline">
                        {qtdIgnoradas} {qtdIgnoradas === 1 ? 'ignorada' : 'ignoradas'}
                      </Badge>
                    ) : null}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
