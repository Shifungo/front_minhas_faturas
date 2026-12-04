import { AlertCircleIcon, CheckCircle2Icon, LockIcon } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type {
  RequisicaoConfirmacaoConciliacao,
  SugestaoConciliacao,
} from '@/features/conciliacao/api'
import { SugestaoCard } from '@/features/conciliacao/SugestaoCard'
import {
  useConfirmarConciliacao,
  useFecharCompetencia,
  useLancamentosPendentes,
  useReverterConciliacao,
  useSugestoes,
} from '@/features/conciliacao/queries'
import { formatCompetencia } from '@/lib/competencia'
import { formatarPercentual } from '@/lib/formatos'
import { isApiError, problemDetailText } from '@/lib/problem-details'

interface ConciliacaoPageProps {
  /** Competência `AAAA-MM` ativa, ou `null` para a API decidir. */
  readonly competencia: string | null
  readonly embutida?: boolean
}

/**
 * Grupo confirmado nesta sessão.
 *
 * `/api/conciliacao` não lista grupos: o `grupoId` só existe na resposta da
 * confirmação, então a reversão fica disponível enquanto a página guarda esse
 * resultado (`docs/04-api.md` §4.5).
 */
interface GrupoConfirmado {
  readonly grupoId: string
  readonly estabelecimento: string
  readonly tipoMatch: string
  readonly lancamentos: number
}

function descreverSugestoes(total: number): string {
  return total === 1 ? '1 sugestão pendente' : `${total} sugestões pendentes`
}

function descreverLibertados(total: number): string {
  return total === 1
    ? 'Conciliação revertida: 1 lançamento voltou para Pendente.'
    : `Conciliação revertida: ${total} lançamentos voltaram para Pendente.`
}

/**
 * Sugestões de conciliação da competência (`GET /api/conciliacao/sugestoes`).
 *
 * A tela nunca compara valores nem recalcula score: confirmar devolve o grupo,
 * o score final e a diferença calculados pelo servidor (`docs/08-frontend.md`
 * §5.2 e §9, regra 2).
 */
export function ConciliacaoPage({ competencia, embutida = false }: ConciliacaoPageProps) {
  const sugestoes = useSugestoes(competencia)
  const pendentes = useLancamentosPendentes(competencia)

  const confirmar = useConfirmarConciliacao()
  const reverter = useReverterConciliacao()
  const fechar = useFecharCompetencia()

  const [mensagem, setMensagem] = useState<string | null>(null)
  const [grupos, setGrupos] = useState<readonly GrupoConfirmado[]>([])

  const competenciaExibida =
    competencia === null ? 'automática (decidida pela API)' : formatCompetencia(competencia)
  const itens = sugestoes.data?.itens ?? []
  const erroMutacao = confirmar.isError
    ? confirmar.error
    : reverter.isError
      ? reverter.error
      : fechar.isError
        ? fechar.error
        : null

  function confirmarSugestao(
    sugestao: SugestaoConciliacao,
    requisicao: RequisicaoConfirmacaoConciliacao,
  ) {
    setMensagem(null)

    confirmar.mutate(requisicao, {
      onSuccess: (resposta) => {
        setMensagem(
          `Conciliação confirmada com score ${formatarPercentual(resposta.score)}.`,
        )
        setGrupos((atual) => [
          ...atual,
          {
            grupoId: resposta.grupoId,
            estabelecimento:
              resposta.lancamentos[0]?.estabelecimento ?? sugestao.lancamento.estabelecimento,
            tipoMatch: resposta.tipoMatch,
            lancamentos: resposta.lancamentos.length,
          },
        ])
      },
    })
  }

  function reverterGrupo(grupoId: string) {
    setMensagem(null)

    reverter.mutate(grupoId, {
      onSuccess: (resposta) => {
        setMensagem(descreverLibertados(Number(resposta.lancamentosLibertados)))
        setGrupos((atual) => atual.filter((grupo) => grupo.grupoId !== resposta.grupoId))
      },
    })
  }

  function fecharCompetencia() {
    setMensagem(null)

    fechar.mutate(competencia === null ? null : { competencia }, {
      onSuccess: (resposta) => {
        const naoLocalizados = Number(resposta.naoLocalizados)
        const alertas = Number(resposta.alertasGerados)

        setMensagem(
          `Competência ${formatCompetencia(resposta.competencia)} fechada: ` +
            `${naoLocalizados} lançamento(s) sem par e ${alertas} alerta(s) gerado(s).`,
        )
      },
    })
  }

  function renderizarSugestoes() {
    if (sugestoes.isPending) {
      return <Skeleton className="h-56 w-full" />
    }

    if (sugestoes.isError) {
      return (
        <ErrorState
          titulo="Não foi possível carregar as sugestões"
          erro={sugestoes.error}
          aoTentarNovamente={() => void sugestoes.refetch()}
        />
      )
    }

    if (itens.length === 0) {
      return (
        <EmptyState
          titulo="Nenhuma sugestão pendente"
          descricao="Pares entre 65% e 89% de similaridade aparecem aqui. Acima disso a API concilia sozinha; abaixo, o lançamento fica Pendente."
          icone={<CheckCircle2Icon className="size-8" />}
        />
      )
    }

    return (
      <ul className="space-y-3">
        {itens.map((sugestao) => (
          <li key={sugestao.lancamentoId}>
            <SugestaoCard
              sugestao={sugestao}
              outrosPendentes={pendentes.data ?? []}
              confirmando={
                confirmar.isPending &&
                confirmar.variables !== undefined &&
                confirmar.variables.lancamentoIds.includes(sugestao.lancamentoId)
              }
              aoConfirmar={(requisicao) => confirmarSugestao(sugestao, requisicao)}
            />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <section className="space-y-6">
      {embutida ? null : (
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Conciliação</h1>
          <p className="text-sm text-muted-foreground">
            Pares entre lançamentos registrados e transações de {competenciaExibida}. Confirmar cria o
            grupo; fechar marca como não localizado o que ficou sem par.
          </p>
        </header>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <output data-testid="conciliacao-total" aria-live="polite" className="text-sm">
          {descreverSugestoes(itens.length)}
        </output>
        <Button
          type="button"
          variant="outline"
          onClick={fecharCompetencia}
          disabled={fechar.isPending}
        >
          <LockIcon aria-hidden="true" />
          {fechar.isPending ? 'Fechando…' : 'Fechar competência'}
        </Button>
      </div>

      {mensagem === null ? null : (
        <Alert>
          <CheckCircle2Icon aria-hidden="true" />
          <AlertTitle>Ação concluída</AlertTitle>
          <AlertDescription>{mensagem}</AlertDescription>
        </Alert>
      )}

      {erroMutacao === null ? null : (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertTitle>Não foi possível concluir a ação</AlertTitle>
          <AlertDescription>
            <p>{isApiError(erroMutacao) ? problemDetailText(erroMutacao) : 'Tente novamente.'}</p>
          </AlertDescription>
        </Alert>
      )}

      {renderizarSugestoes()}

      {grupos.length === 0 ? null : (
        <section className="space-y-2" aria-labelledby="grupos-confirmados">
          <h2 id="grupos-confirmados" className="text-lg font-semibold tracking-tight">
            Confirmadas nesta sessão
          </h2>
          <p className="text-xs text-muted-foreground">
            A reversão fica disponível enquanto esta página mantém o identificador do grupo.
          </p>
          <ul className="space-y-2">
            {grupos.map((grupo) => (
              <li
                key={grupo.grupoId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">{grupo.estabelecimento}</p>
                  <p className="text-xs text-muted-foreground">
                    {grupo.lancamentos === 1
                      ? '1 lançamento no grupo'
                      : `${grupo.lancamentos} lançamentos no grupo`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{grupo.tipoMatch}</Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => reverterGrupo(grupo.grupoId)}
                    disabled={reverter.isPending && reverter.variables === grupo.grupoId}
                    aria-label={`Reverter conciliação de ${grupo.estabelecimento}`}
                  >
                    {reverter.isPending && reverter.variables === grupo.grupoId
                      ? 'Revertendo…'
                      : 'Reverter'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  )
}
