import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'
import type { LancamentoFiltro } from '@/lib/api/query-keys'

/**
 * Chamadas HTTP do log diário de lançamentos (`docs/04-api.md` §4.4).
 *
 * Todo acesso à API mora aqui, tipado pelo `schema.d.ts`
 * (`docs/08-frontend.md` §6, regra 2). Criar um lançamento pode conciliá-lo na
 * hora ou gerar sugestão — quem decide é a API, e o status devolvido é o que a
 * tela exibe.
 */

export type LancamentoTemporarioResposta = components['schemas']['LancamentoTemporarioResposta']
export type RespostaListaLancamentos = components['schemas']['RespostaListaLancamentos']
export type RequisicaoLancamento = components['schemas']['RequisicaoLancamento']
export type RequisicaoEdicaoLancamento = components['schemas']['RequisicaoEdicaoLancamento']
export type StatusLancamentoTemporario = components['schemas']['StatusLancamentoTemporario']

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

/** Lançamentos da competência e do status pedidos; sem filtro, a API decide. */
export async function listarLancamentos(
  filtro: LancamentoFiltro,
): Promise<RespostaListaLancamentos> {
  return expectOk(await api.GET('/api/lancamentos', { params: { query: montarFiltro(filtro) } }))
}

/** Registra um lançamento e devolve o estado já conciliado, sugerido ou pendente. */
export async function criarLancamento(
  requisicao: RequisicaoLancamento,
): Promise<LancamentoTemporarioResposta> {
  return expectOk(await api.POST('/api/lancamentos', { body: requisicao }))
}

/** Edita um lançamento Pendente/Sugerido; a API devolve 409 se já conciliado. */
export async function editarLancamento(
  id: string,
  requisicao: RequisicaoEdicaoLancamento,
): Promise<LancamentoTemporarioResposta> {
  return expectOk(
    await api.PATCH('/api/lancamentos/{id}', {
      params: { path: { id } },
      body: requisicao,
    }),
  )
}

/** Descarta logicamente o lançamento (`204`); o log do documento não é apagado. */
export async function descartarLancamento(id: string): Promise<void> {
  expectOk(await api.DELETE('/api/lancamentos/{id}', { params: { path: { id } } }))
}
