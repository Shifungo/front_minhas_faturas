import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

/**
 * Contrato do consultor (`docs/04-api.md` §4.8).
 *
 * Todos os tipos vêm de `schema.d.ts` (§9, regra 1). Números e vereditos são
 * sempre do motor determinístico do backend; o `parecer` é texto do provedor de
 * IA e nunca é somado, comparado ou reinterpretado aqui.
 */

export type AlertaResposta = components['schemas']['AlertaResposta']
export type AlternativaCompraResposta = components['schemas']['AlternativaCompraResposta']
export type RequisicaoChatConsultor = components['schemas']['RequisicaoChatConsultor']
export type RequisicaoSimulacaoCompra = components['schemas']['RequisicaoSimulacaoCompra']
export type RespostaChatConsultor = components['schemas']['RespostaChatConsultor']
export type RespostaResumoDiario = components['schemas']['RespostaResumoDiario']
export type RespostaSimulacaoCompra = components['schemas']['RespostaSimulacaoCompra']
export type RespostaLimites = components['schemas']['RespostaLimites']
export type SeveridadeAlerta = components['schemas']['SeveridadeAlerta']
export type TipoAlerta = components['schemas']['TipoAlerta']
export type TipoAlternativaCompra = components['schemas']['TipoAlternativaCompra']
export type VereditoSimulacao = components['schemas']['VereditoSimulacao']

/**
 * `POST /api/consultor/simulacoes`.
 *
 * Grava as premissas usadas no parecer; `201` devolve veredito, alternativas e
 * o texto. `422` quando `valorTotal` ou `numParcelas` não fazem sentido.
 */
export async function simularCompra(
  requisicao: RequisicaoSimulacaoCompra,
): Promise<RespostaSimulacaoCompra> {
  return expectOk(await api.POST('/api/consultor/simulacoes', { body: requisicao }))
}

/**
 * `GET /api/consultor/simulacoes/{id}`.
 *
 * Refaz o veredito a partir das premissas gravadas, sem chamar o provedor de IA
 * — é a prova de que os números vêm do motor determinístico.
 */
export async function reproduzirSimulacao(id: string): Promise<RespostaSimulacaoCompra> {
  return expectOk(await api.GET('/api/consultor/simulacoes/{id}', { params: { path: { id } } }))
}

/** `POST /api/consultor/consultas` — pergunta livre respondida pelas ferramentas do backend. */
export async function consultarAgente(
  requisicao: RequisicaoChatConsultor,
): Promise<RespostaChatConsultor> {
  return expectOk(await api.POST('/api/consultor/consultas', { body: requisicao }))
}

/**
 * `GET /api/consultor/resumo-diario`.
 *
 * A competência do resumo é a que a API considera corrente: a rota não aceita
 * `?competencia=` e o navegador não deduz o mês (§9, regra 8).
 */
export async function obterResumoDiario(): Promise<RespostaResumoDiario> {
  return expectOk(await api.GET('/api/consultor/resumo-diario'))
}
