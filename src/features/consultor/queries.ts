import { useMutation, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/api/query-keys'
import {
  consultarAgente,
  obterResumoDiario,
  reproduzirSimulacao,
  simularCompra,
} from './api'
import type {
  RequisicaoChatConsultor,
  RequisicaoSimulacaoCompra,
  RespostaChatConsultor,
  RespostaResumoDiario,
  RespostaSimulacaoCompra,
} from './api'

/** Competência resolvida pelo servidor: o resumo diário não recebe competência. */
export const COMPETENCIA_AUTOMATICA = 'atual'

/** `429` no consultor é transitório: até duas novas tentativas com backoff exponencial. */
function deveTentarNovamente(tentativa: number, erro: unknown): boolean {
  if (tentativa >= 3) return false
  const status = (erro as { status?: number } | null)?.status
  return status === 429
}

export function useResumoDiario(competencia: string) {
  return useQuery<RespostaResumoDiario>({
    queryKey: queryKeys.resumoDiario(competencia),
    queryFn: () => obterResumoDiario(),
    retry: deveTentarNovamente,
    retryDelay: (tentativa) => Math.min(1000 * 2 ** tentativa, 4000),
  })
}

export function useSimularCompra() {
  return useMutation<RespostaSimulacaoCompra, unknown, RequisicaoSimulacaoCompra>({
    mutationFn: (requisicao) => simularCompra(requisicao),
  })
}

export function useReproduzirSimulacao() {
  return useMutation<RespostaSimulacaoCompra, unknown, string>({
    mutationFn: (id) => reproduzirSimulacao(id),
  })
}

export function useConsultarAgente() {
  return useMutation<RespostaChatConsultor, unknown, RequisicaoChatConsultor>({
    mutationFn: (requisicao) => consultarAgente(requisicao),
  })
}
