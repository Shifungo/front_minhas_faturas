import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'
import type { AlertaFiltro } from '@/lib/api/query-keys'

/**
 * Contrato de alertas (`docs/04-api.md` §4.7).
 *
 * Todos os tipos vêm de `schema.d.ts` (§9, regra 1). A API decide severidade,
 * competência e quais alertas são gerados; a tela só lista, filtra e pede a
 * resolução de um item existente.
 */

export type AlertaResposta = components['schemas']['AlertaResposta']
export type RespostaAlertas = components['schemas']['RespostaAlertas']
export type RespostaGeracaoAlertas = components['schemas']['RespostaGeracaoAlertas']
export type SeveridadeAlerta = components['schemas']['SeveridadeAlerta']
export type TipoAlerta = components['schemas']['TipoAlerta']

/** Situação mostrada na tela; traduzida para o parâmetro `resolvido` da API. */
export type SituacaoAlerta = 'aberto' | 'resolvido'

function montarFiltro(filtro: AlertaFiltro) {
  const resolvido =
    filtro.situacao === 'aberto' ? false : filtro.situacao === 'resolvido' ? true : undefined

  return {
    ...(filtro.competencia === undefined || filtro.competencia === ''
      ? {}
      : { competencia: filtro.competencia }),
    ...(resolvido === undefined ? {} : { resolvido }),
  }
}

/**
 * `GET /api/alertas`.
 *
 * A competência vem do seletor global; sem competência a API devolve todas.
 * A rota aceita somente `competencia` e `resolvido`, então nenhuma situação
 * intermediária é inventada aqui (§9, regra 8).
 */
export async function listarAlertas(filtro: AlertaFiltro = {}): Promise<RespostaAlertas> {
  return expectOk(await api.GET('/api/alertas', { params: { query: montarFiltro(filtro) } }))
}

/**
 * `POST /api/alertas/{id}/resolver`.
 *
 * `404` quando o alerta não existe, `409` quando já foi resolvido ou está em
 * estado incompatível e `422` quando o identificador é inválido.
 */
export async function resolverAlerta(id: string): Promise<AlertaResposta> {
  return expectOk(await api.POST('/api/alertas/{id}/resolver', { params: { path: { id } } }))
}

/**
 * `POST /api/alertas/gerar`.
 *
 * Roda a geração determinística do backend e devolve quantos alertas foram
 * criados e quantos foram ignorados por já existirem.
 */
export async function gerarAlertas(): Promise<RespostaGeracaoAlertas> {
  return expectOk(await api.POST('/api/alertas/gerar'))
}
