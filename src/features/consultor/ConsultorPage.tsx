import { useState } from 'react'
import { AlertTriangleIcon } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { ErrorState } from '@/components/ErrorState'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCompetencia } from '@/lib/competencia'
import { isApiError, problemDetailText } from '@/lib/problem-details'
import type {
  RequisicaoSimulacaoCompra,
  RespostaSimulacaoCompra,
} from '@/features/consultor/api'
import { ChatConsultor, type InteracaoConsultor } from '@/features/consultor/ChatConsultor'
import {
  COMPETENCIA_AUTOMATICA,
  useConsultarAgente,
  useReproduzirSimulacao,
  useResumoDiario,
  useSimularCompra,
} from '@/features/consultor/queries'
import { ResumoDiarioCard } from '@/features/consultor/ResumoDiarioCard'
import { SimulacaoCard } from '@/features/consultor/SimulacaoCard'
import { SimulacaoForm } from '@/features/consultor/SimulacaoForm'

interface ErroMutacaoProps {
  readonly titulo: string
  readonly erro: unknown
}

/** Falha de escrita no consultor: `422` mostra o `detail` da API, o resto pede nova tentativa. */
function ErroMutacao({ titulo, erro }: ErroMutacaoProps) {
  return (
    <Alert variant="destructive" data-testid="consultor-erro">
      <AlertTriangleIcon aria-hidden="true" />
      <AlertTitle>{titulo}</AlertTitle>
      <AlertDescription>
        {isApiError(erro) ? problemDetailText(erro) : 'Tente novamente.'}
      </AlertDescription>
    </Alert>
  )
}

interface ConsultorPageProps {
  readonly competencia: string | null
}

/**
 * Consultor (`docs/08-frontend.md` §7).
 *
 * Três leituras independentes: resumo diário determinístico, simulação de
 * compra e chat. Cada seção trata a própria falha — um `503` no consultor não
 * impede ver o resumo diário, e vice-versa (`docs/08-frontend.md` §8).
 */
export function ConsultorPage({ competencia }: ConsultorPageProps) {
  const resumo = useResumoDiario(competencia ?? COMPETENCIA_AUTOMATICA)
  const simular = useSimularCompra()
  const reproduzir = useReproduzirSimulacao()
  const consultar = useConsultarAgente()

  const [simulacao, setSimulacao] = useState<RespostaSimulacaoCompra | null>(null)
  const [historico, setHistorico] = useState<InteracaoConsultor[]>([])

  const erroSimulacao = simular.error ?? reproduzir.error

  function enviarSimulacao(requisicao: RequisicaoSimulacaoCompra) {
    simular.mutate(requisicao, {
      onSuccess: (dados) => setSimulacao(dados),
    })
  }

  function reproduzirVeredito() {
    if (simulacao === null) return
    reproduzir.mutate(simulacao.simulacaoId, {
      onSuccess: (dados) => setSimulacao(dados),
    })
  }

  function perguntar(pergunta: string) {
    consultar.mutate(
      { pergunta, contexto: competencia },
      {
        onSuccess: (resposta) => {
          setHistorico((atual) => [...atual, { pergunta, resposta }])
        },
      },
    )
  }

  function renderizarResumo() {
    if (resumo.data === undefined) {
      return resumo.isError ? (
        <ErrorState
          erro={resumo.error}
          titulo="Resumo diário indisponível"
          aoTentarNovamente={() => void resumo.refetch()}
        />
      ) : (
        <Skeleton className="h-64 w-full" />
      )
    }

    return <ResumoDiarioCard resumo={resumo.data} />
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Consultor</h1>
        <p className="text-sm text-muted-foreground">
          Resumo diário da API, simulação de compra com veredito determinístico e chat sobre os
          dados de{' '}
          {competencia === null ? 'a competência corrente' : formatCompetencia(competencia)}.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Resumo diário</h2>
        {renderizarResumo()}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Simulação de compra</h2>
        <SimulacaoForm
          competencia={competencia}
          enviando={simular.isPending}
          aoEnviar={enviarSimulacao}
        />
        {erroSimulacao ? (
          <ErroMutacao titulo="Não foi possível simular a compra" erro={erroSimulacao} />
        ) : null}
        {simulacao !== null ? (
          <SimulacaoCard
            simulacao={simulacao}
            reproduzindo={reproduzir.isPending}
            aoReproduzir={reproduzirVeredito}
          />
        ) : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Chat</h2>
        <ChatConsultor
          historico={historico}
          enviando={consultar.isPending}
          erro={consultar.error}
          aoPerguntar={perguntar}
        />
      </section>
    </div>
  )
}
