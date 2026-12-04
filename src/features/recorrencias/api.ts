import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'
import { toApiError } from '@/lib/problem-details'

export type RespostaResumoRecorrenciasMes = components['schemas']['RespostaResumoRecorrenciasMes']
export type ResumoRecorrenciaMesItem = components['schemas']['ResumoRecorrenciaMesItem']
export type StatusOcorrenciaRecorrencia = components['schemas']['StatusOcorrenciaRecorrencia']
export type TipoJustificativaRecorrencia = components['schemas']['TipoJustificativaRecorrencia']
export type TipoAlteracaoValor = components['schemas']['TipoAlteracaoValor']
export type RequisicaoJustificarRecorrencia = components['schemas']['RequisicaoJustificarRecorrencia']
export type TransacaoCandidataMes = components['schemas']['TransacaoResposta']

export async function obterResumoRecorrenciasMes(
  competencia: string | null,
  titularId: string | null = null,
): Promise<RespostaResumoRecorrenciasMes> {
  return expectOk(
    await api.GET('/api/recorrencias/resumo', {
      params: {
        query: {
          ...(competencia !== null && competencia !== '' ? { competencia } : {}),
          ...(titularId !== null && titularId !== '' ? { titularId } : {}),
        },
      },
    }),
  )
}

export async function justificarRecorrenciaMes(
  recorrenciaId: string,
  competencia: string,
  body: RequisicaoJustificarRecorrencia,
): Promise<void> {
  expectOk(
    await api.PUT('/api/recorrencias/{id}/justificativas/{competencia}', {
      params: { path: { id: recorrenciaId, competencia } },
      body,
    }),
  )
}

export async function vincularTransacaoMes(
  recorrenciaId: string,
  transacaoId: string,
): Promise<void> {
  const resultado = await api.POST('/api/recorrencias/{id}/vinculos', {
    params: { path: { id: recorrenciaId } },
    body: { transacaoId, aprenderFuturas: false, escopoGlobal: false },
  })
  if (resultado.error !== undefined) {
    throw toApiError(resultado.response.status, resultado.error)
  }
}

export async function listarTransacoesSemRecorrenciaMes(
  competencia: string,
  contaId: string,
): Promise<TransacaoCandidataMes[]> {
  const pagina = expectOk(
    await api.GET('/api/transacoes', {
      params: {
        query: {
          competencia,
          contaId,
          apenasSemRecorrencia: true,
          pagina: 1,
          tamanhoPagina: 25,
        },
      },
    }),
  )
  return pagina.itens
}
