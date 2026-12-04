import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/api/query-keys'
import {
  obterLimites,
  obterProjecao,
  obterRelatorioCompetencia,
} from '@/features/fluxo-caixa/api'

/**
 * Estado de servidor do fluxo de caixa.
 *
 * As três consultas são somente leitura e derivam da mesma fonte do backend
 * (AD-4): projeção, limites e relatório nunca são recalculados aqui. A chave
 * inclui a competência mesmo na projeção, porque a invalidação após uma
 * escrita precisa acertar todas as telas mensais (§6, regra 3).
 */

const COMPETENCIA_AUTOMATICA = 'atual'

export function chaveProjecao(
  competencia: string | null,
  meses: number,
  titularId: string | null = null,
) {
  return queryKeys.fluxoCaixaProjecao(competencia ?? COMPETENCIA_AUTOMATICA, meses, titularId)
}

export function chaveLimites(competencia: string | null, titularId: string | null = null) {
  return queryKeys.fluxoCaixaLimites(competencia ?? COMPETENCIA_AUTOMATICA, titularId)
}

export function useProjecao(
  competencia: string | null,
  meses: number,
  titularId: string | null = null,
) {
  return useQuery({
    queryKey: chaveProjecao(competencia, meses, titularId),
    queryFn: () => obterProjecao(meses, titularId),
  })
}

export function useLimites(competencia: string | null, titularId: string | null = null) {
  return useQuery({
    queryKey: chaveLimites(competencia, titularId),
    queryFn: () => obterLimites(competencia, titularId),
  })
}

/**
 * Relatório da competência efetiva.
 *
 * Sem `?competencia=` na URL a tela não inventa um mês: usa a competência que
 * a própria API devolveu em `/limites` e só então busca o relatório. Enquanto
 * ela não chega, a consulta fica desabilitada em vez de disparar com um valor
 * adivinhado.
 */
export function useRelatorioCompetencia(
  competencia: string | null,
  titularId: string | null = null,
) {
  return useQuery({
    queryKey: queryKeys.relatorio(competencia ?? COMPETENCIA_AUTOMATICA, titularId),
    queryFn: () => {
      if (competencia === null || competencia === '') {
        throw new Error('Competência ausente para o relatório.')
      }

      return obterRelatorioCompetencia(competencia, titularId)
    },
    enabled: competencia !== null && competencia !== '',
  })
}
