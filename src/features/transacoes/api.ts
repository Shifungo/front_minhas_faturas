import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'
import type { LancamentoFiltro } from '@/lib/api/query-keys'

/**
 * Chamadas HTTP da visão consolidada de transações.
 *
 * `docs/08-frontend.md` §7 projeta `GET /api/transacoes` e `PATCH /api/transacoes/{id}`,
 * mas o contrato gerado ainda não expõe essas rotas. A visão consolidada usa o
 * log de lançamentos — `GET /api/lancamentos` e `PATCH /api/lancamentos/{id}` —
 * que é a superfície existente para listar e editar categoria/estabelecimento.
 */

export type TransacaoResposta = components['schemas']['LancamentoTemporarioResposta']
export type RespostaListaTransacoes = components['schemas']['RespostaListaLancamentos']
export type RequisicaoEdicaoTransacao = components['schemas']['RequisicaoEdicaoLancamento']
export type StatusTransacao = components['schemas']['StatusLancamentoTemporario']

/** Converte o filtro local no formato de query string do contrato. */
function montarFiltro(filtro: LancamentoFiltro): { status?: string; competencia?: string } {
  const query: { status?: string; competencia?: string } = {}

  if (filtro.status !== undefined && filtro.status !== '') {
    query.status = filtro.status
  }

  if (filtro.competencia !== undefined && filtro.competencia !== '') {
    query.competencia = filtro.competencia
  }

  return query
}

/** Transações da competência e do status pedidos. */
export async function listarTransacoes(
  filtro: LancamentoFiltro,
): Promise<RespostaListaTransacoes> {
  return expectOk(await api.GET('/api/lancamentos', { params: { query: montarFiltro(filtro) } }))
}

/** Edita categoria e estabelecimento de um lançamento Pendente/Sugerido. */
export async function editarTransacao(
  id: string,
  requisicao: RequisicaoEdicaoTransacao,
): Promise<TransacaoResposta> {
  return expectOk(
    await api.PATCH('/api/lancamentos/{id}', {
      params: { path: { id } },
      body: requisicao,
    }),
  )
}
