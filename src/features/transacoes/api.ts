import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'
import type { TransacaoFiltro } from '@/lib/api/query-keys'

/**
 * Chamadas HTTP da visão consolidada de transações (`docs/04-api.md` §4.3 e Fase 8B).
 */

export type TransacaoResposta = components['schemas']['TransacaoResposta']
export type PaginaTransacoes = components['schemas']['PaginaTransacoes']
export type RequisicaoEdicaoTransacao = components['schemas']['RequisicaoEditarTransacao']
export type StatusRevisao = components['schemas']['StatusRevisao']
export type RecorrenciaResumoTransacao = components['schemas']['RecorrenciaResposta']
export type RequisicaoCriarRecorrenciaTransacao = components['schemas']['RequisicaoCriarRecorrencia']
export type NaturezaRecorrencia = components['schemas']['NaturezaRecorrencia']
export type TipoRecorrencia = components['schemas']['TipoRecorrencia']
export type DirecaoRecorrencia = components['schemas']['DirecaoRecorrencia']

export const TAMANHO_PAGINA_TRANSACOES = 20

function montarFiltro(filtro: TransacaoFiltro) {
  return {
    ...(filtro.competencia !== undefined && filtro.competencia !== ''
      ? { competencia: filtro.competencia }
      : {}),
    ...(filtro.contaId !== undefined && filtro.contaId !== '' ? { contaId: filtro.contaId } : {}),
    ...(filtro.categoriaId !== undefined && filtro.categoriaId !== ''
      ? { categoriaId: filtro.categoriaId }
      : {}),
    ...(filtro.documentoId !== undefined && filtro.documentoId !== ''
      ? { documentoId: filtro.documentoId }
      : {}),
    ...(filtro.revisao !== undefined && filtro.revisao !== '' ? { revisao: filtro.revisao } : {}),
    ...(filtro.busca !== undefined && filtro.busca.trim() !== ''
      ? { busca: filtro.busca.trim() }
      : {}),
    ...(filtro.apenasSemRecorrencia === true ? { apenasSemRecorrencia: true } : {}),
    ...(filtro.ignorada !== undefined ? { ignorada: filtro.ignorada } : {}),
    ...(filtro.pagina !== undefined ? { pagina: filtro.pagina } : {}),
    ...(filtro.tamanhoPagina !== undefined ? { tamanhoPagina: filtro.tamanhoPagina } : {}),
  }
}

/** Transações extraídas da competência com paginação e filtros. */
export async function listarTransacoes(filtro: TransacaoFiltro): Promise<PaginaTransacoes> {
  return expectOk(await api.GET('/api/transacoes', { params: { query: montarFiltro(filtro) } }))
}

/** Edita categoria, nome de exibição, contrapartida, recorrência e/ou aprendizado de regra. */
export async function editarTransacao(
  id: string,
  requisicao: RequisicaoEdicaoTransacao,
): Promise<TransacaoResposta> {
  return expectOk(
    await api.PATCH('/api/transacoes/{id}', {
      params: { path: { id } },
      body: requisicao,
    }),
  )
}

/** Lista recorrências ativas para vínculo direto na tela de transações. */
export async function listarRecorrenciasParaVinculo(): Promise<RecorrenciaResumoTransacao[]> {
  return expectOk(
    await api.GET('/api/recorrencias', { params: { query: { incluirInativas: false } } }),
  )
}

/** Cria uma nova recorrência a partir de uma transação existente. */
export async function criarRecorrenciaDaTransacao(
  body: RequisicaoCriarRecorrenciaTransacao,
): Promise<RecorrenciaResumoTransacao> {
  return expectOk(await api.POST('/api/recorrencias', { body }))
}
