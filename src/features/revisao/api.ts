import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

/**
 * Chamadas HTTP da fila de revisão (`docs/04-api.md` §4.3).
 *
 * Todo acesso à API mora aqui, tipado pelo `schema.d.ts`
 * (`docs/08-frontend.md` §6, regra 2). Aprovar, corrigir e aplicar retroativo
 * devolvem o estado final da transação — a tela nunca o deduz.
 */

export type TransacaoEmRevisao = components['schemas']['TransacaoEmRevisao']
export type RespostaFilaRevisao = components['schemas']['RespostaFilaRevisao']
export type RespostaRevisao = components['schemas']['RespostaRevisao']
export type StatusRevisao = components['schemas']['StatusRevisao']
export type RequisicaoCorrecaoRevisao = components['schemas']['RequisicaoCorrecaoRevisao']
export type RequisicaoAplicacaoRetroativa =
  components['schemas']['RequisicaoAplicacaoRetroativa']
export type RespostaAplicacaoRetroativa = components['schemas']['RespostaAplicacaoRetroativa']

/** Itens pendentes da competência; sem valor, a API decide o mês. */
export async function listarRevisao(competencia: string | null): Promise<RespostaFilaRevisao> {
  return expectOk(
    await api.GET('/api/revisao', {
      params: { query: competencia === null ? {} : { competencia } },
    }),
  )
}

/** Aprova o item mantendo a categoria sugerida. */
export async function aprovarRevisao(transacaoId: string): Promise<RespostaRevisao> {
  return expectOk(
    await api.POST('/api/revisao/{id}/aprovar', { params: { path: { id: transacaoId } } }),
  )
}

/** Corrige a categoria e aprende uma regra manual para o estabelecimento. */
export async function corrigirRevisao(
  transacaoId: string,
  requisicao: RequisicaoCorrecaoRevisao,
): Promise<RespostaRevisao> {
  return expectOk(
    await api.POST('/api/revisao/{id}/corrigir', {
      params: { path: { id: transacaoId } },
      body: requisicao,
    }),
  )
}

/**
 * Reaplica a regra manual do estabelecimento em competências anteriores.
 *
 * O corpo é anulável no contrato: `null` deixa a API escolher a competência
 * inicial; `{ competenciaInicial }` ancora o início da reaplicação.
 */
export async function aplicarRetroativo(
  transacaoId: string,
  requisicao: RequisicaoAplicacaoRetroativa | null,
): Promise<RespostaAplicacaoRetroativa> {
  return expectOk(
    await api.POST('/api/revisao/{id}/aplicar-retroativo', {
      params: { path: { id: transacaoId } },
      body: requisicao,
    }),
  )
}
