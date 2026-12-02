import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

/**
 * Chamadas HTTP de compras parceladas (`docs/04-api.md` §4.5).
 *
 * Criar uma compra gera as parcelas previstas no backend; o front apenas
 * apresenta o que voltou. `POST /api/compras` é idempotente por
 * `(ContaId, EstabelecimentoNormalizado, DataCompra, TotalParcelas)`, então
 * repetir a mesma compra devolve `409` — a tela mostra o `detail`.
 */

export type CompraResposta = components['schemas']['CompraResposta']
export type RequisicaoCompra = components['schemas']['RequisicaoCompra']
export type ParcelaCompraResposta = components['schemas']['ParcelaCompraResposta']
export type StatusCompra = components['schemas']['StatusCompra']

/** Cria a compra parcelada e devolve as parcelas já geradas pela API. */
export async function criarCompra(requisicao: RequisicaoCompra): Promise<CompraResposta> {
  return expectOk(await api.POST('/api/compras', { body: requisicao }))
}

/** Obtém a compra e as parcelas geradas pelo identificador. */
export async function obterCompra(id: string): Promise<CompraResposta> {
  return expectOk(await api.GET('/api/compras/{id}', { params: { path: { id } } }))
}
