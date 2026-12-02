import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

/**
 * Contrato de conciliação log ↔ transação (`docs/04-api.md` §4.5).
 *
 * Todos os tipos vêm de `schema.d.ts`; nada é reescrito à mão
 * (`docs/08-frontend.md` §9, regra 1). Os wrappers existem porque a feature só
 * fala com o servidor por aqui (§6, regra 2).
 */

export type ComponentesScore = components['schemas']['ComponentesScore']
export type LancamentoTemporarioResposta =
  components['schemas']['LancamentoTemporarioResposta']
export type RequisicaoConfirmacaoConciliacao =
  components['schemas']['RequisicaoConfirmacaoConciliacao']
export type RequisicaoFechamentoCompetencia =
  components['schemas']['RequisicaoFechamentoCompetencia']
export type RespostaConciliacao = components['schemas']['RespostaConciliacao']
export type RespostaFechamentoCompetencia =
  components['schemas']['RespostaFechamentoCompetencia']
export type RespostaReversao = components['schemas']['RespostaReversao']
export type RespostaSugestoes = components['schemas']['RespostaSugestoes']
export type SugestaoConciliacao = components['schemas']['SugestaoConciliacao']
export type TipoMatch = components['schemas']['TipoMatch']
export type TransacaoConciliadaResposta =
  components['schemas']['TransacaoConciliadaResposta']

/** Pares na faixa de sugestão da competência; `null` deixa a API decidir. */
export async function listarSugestoes(competencia: string | null): Promise<RespostaSugestoes> {
  return expectOk(
    await api.GET('/api/conciliacao/sugestoes', {
      params: {
        query: competencia === null || competencia === '' ? {} : { competencia },
      },
    }),
  )
}

/**
 * Lançamentos ainda `Pendente` da competência.
 *
 * A feature não pode importar `features/lancamentos` (§6, regra 1), então este
 * wrapper fino repete a consulta que a tela de lançamentos já faz. Ele só
 * alimenta a escolha de grupo N:1; quem concilia é sempre `/api/conciliacao`.
 */
export async function listarLancamentosPendentes(
  competencia: string | null,
): Promise<LancamentoTemporarioResposta[]> {
  const resposta = expectOk(
    await api.GET('/api/lancamentos', {
      params: {
        query:
          competencia === null || competencia === ''
            ? { status: 'Pendente' }
            : { status: 'Pendente', competencia },
      },
    }),
  )

  return resposta.itens
}

/** Confirma o grupo (1:1 ou N:1) e devolve score, componentes e o `grupoId`. */
export async function confirmarConciliacao(
  requisicao: RequisicaoConfirmacaoConciliacao,
): Promise<RespostaConciliacao> {
  return expectOk(await api.POST('/api/conciliacao/confirmar', { body: requisicao }))
}

/** Reverte o grupo; os lançamentos voltam a `Pendente`. */
export async function reverterConciliacao(grupoId: string): Promise<RespostaReversao> {
  return expectOk(
    await api.POST('/api/conciliacao/{grupoId}/reverter', {
      params: { path: { grupoId } },
    }),
  )
}

/** Fecha a competência; `null` deixa a API usar a competência corrente. */
export async function fecharCompetencia(
  requisicao: RequisicaoFechamentoCompetencia | null,
): Promise<RespostaFechamentoCompetencia> {
  return expectOk(await api.POST('/api/conciliacao/fechar', { body: requisicao }))
}
