import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

/**
 * Contrato de fluxo de caixa (`docs/04-api.md` §4.7).
 *
 * Todos os tipos vêm de `schema.d.ts` (§9, regra 1). As três rotas são
 * somente leitura: projeção do horizonte, limites de gasto variável da
 * competência e relatório da competência com o mesmo bloco de projeção.
 */

export type ComparativoResposta = components['schemas']['ComparativoResposta']
export type CompetenciaProjetadaResposta = components['schemas']['CompetenciaProjetadaResposta']
export type ProjecaoTitularResposta = components['schemas']['ProjecaoTitularResposta']
export type RespostaLimites = components['schemas']['RespostaLimites']
export type RespostaProjecao = components['schemas']['RespostaProjecao']
export type RespostaRelatorioCompetencia = components['schemas']['RespostaRelatorioCompetencia']
export type StatusPacing = components['schemas']['StatusPacing']
export type TotalCategoriaResposta = components['schemas']['TotalCategoriaResposta']
export type TotalContaResposta = components['schemas']['TotalContaResposta']

/** Horizonte padrão da documentação da API (`docs/04-api.md` §4.7). */
export const HORIZONTE_PADRAO_MESES = 12

/** Faixa aceita pela API: fora de `1..24` a resposta é `422 Horizonte inválido`. */
export const HORIZONTES_DISPONIVEIS = [6, 12, 24] as const

export type HorizonteMeses = (typeof HORIZONTES_DISPONIVEIS)[number]

/**
 * `GET /api/fluxo-caixa/projecao?horizonte=&titularId=`.
 *
 * A projeção começa na competência corrente decidida pela API; a tela nunca
 * recalcula o calendário (`docs/08-frontend.md` §9, regra 8).
 */
export async function obterProjecao(
  meses: number,
  titularId: string | null = null,
): Promise<RespostaProjecao> {
  return expectOk(
    await api.GET('/api/fluxo-caixa/projecao', {
      params: {
        query: {
          horizonte: meses,
          ...(titularId !== null && titularId !== '' ? { titularId } : {}),
        },
      },
    }),
  )
}

/** `GET /api/fluxo-caixa/limites?competencia=&titularId=`; sem competência a API decide o mês. */
export async function obterLimites(
  competencia: string | null,
  titularId: string | null = null,
): Promise<RespostaLimites> {
  return expectOk(
    await api.GET('/api/fluxo-caixa/limites', {
      params: {
        query: {
          ...(competencia !== null && competencia !== '' ? { competencia } : {}),
          ...(titularId !== null && titularId !== '' ? { titularId } : {}),
        },
      },
    }),
  )
}

/** `GET /api/relatorios/competencias/{competencia}?titularId=` — exige a competência no caminho. */
export async function obterRelatorioCompetencia(
  competencia: string,
  titularId: string | null = null,
): Promise<RespostaRelatorioCompetencia> {
  return expectOk(
    await api.GET('/api/relatorios/competencias/{competencia}', {
      params: {
        path: { competencia },
        query: titularId !== null && titularId !== '' ? { titularId } : {},
      },
    }),
  )
}
