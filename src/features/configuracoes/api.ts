import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'
import { toApiError } from '@/lib/problem-details'

/**
 * Chamadas HTTP de cadastros da tela de configurações (`docs/04-api.md` §4.8).
 * Todos os tipos vêm de `schema.d.ts` (`docs/08-frontend.md` §6, regra 2).
 */

export type BancoResposta = components['schemas']['BancoResposta']
export type TitularResposta = components['schemas']['TitularResposta']
export type RequisicaoCriarTitular = components['schemas']['RequisicaoCriarTitular']
export type RequisicaoEditarTitular = components['schemas']['RequisicaoEditarTitular']
export type ConfiguracaoFinanceiraResposta = components['schemas']['ConfiguracaoFinanceiraResposta']
export type RequisicaoAtualizarConfiguracaoFinanceira =
  components['schemas']['RequisicaoAtualizarConfiguracaoFinanceira']

export type ContaResposta = components['schemas']['ContaResposta']
export type RequisicaoCriarConta = components['schemas']['RequisicaoCriarConta']
export type RequisicaoEditarConta = components['schemas']['RequisicaoEditarConta']
export type TipoConta = components['schemas']['TipoConta']

export type CategoriaResposta = components['schemas']['CategoriaResposta']
export type RequisicaoCriarCategoria = components['schemas']['RequisicaoCriarCategoria']
export type RequisicaoEditarCategoria = components['schemas']['RequisicaoEditarCategoria']
export type TipoCategoria = components['schemas']['TipoCategoria']

export type CategoriaRegraResposta = components['schemas']['CategoriaRegraResposta']
export type RequisicaoCriarCategoriaRegra = components['schemas']['RequisicaoCriarCategoriaRegra']

export type RecorrenciaResposta = components['schemas']['RecorrenciaResposta']
export type RequisicaoCriarRecorrencia = components['schemas']['RequisicaoCriarRecorrencia']
export type RequisicaoEditarRecorrencia = components['schemas']['RequisicaoEditarRecorrencia']
export type DirecaoRecorrencia = components['schemas']['DirecaoRecorrencia']
export type NaturezaRecorrencia = components['schemas']['NaturezaRecorrencia']
export type TipoRecorrencia = components['schemas']['TipoRecorrencia']
export type RespostaOcorrenciasRecorrencia = components['schemas']['RespostaOcorrenciasRecorrencia']
export type OcorrenciaRecorrenciaItem = components['schemas']['OcorrenciaRecorrenciaItem']
export type StatusOcorrenciaRecorrencia = components['schemas']['StatusOcorrenciaRecorrencia']
export type TipoJustificativaRecorrencia = components['schemas']['TipoJustificativaRecorrencia']
export type TipoAlteracaoValor = components['schemas']['TipoAlteracaoValor']
export type RequisicaoJustificarRecorrencia = components['schemas']['RequisicaoJustificarRecorrencia']
export type RequisicaoVincularTransacaoRecorrencia =
  components['schemas']['RequisicaoVincularTransacaoRecorrencia']
export type TransacaoParaVinculo = components['schemas']['TransacaoResposta']

export type LancamentoPrevistoResposta = components['schemas']['LancamentoPrevistoResposta']
export type RequisicaoCriarLancamentoPrevisto =
  components['schemas']['RequisicaoCriarLancamentoPrevisto']

export type OrcamentoResposta = components['schemas']['OrcamentoResposta']
export type RequisicaoCriarOrcamento = components['schemas']['RequisicaoCriarOrcamento']

export type MetaResposta = components['schemas']['MetaResposta']
export type RequisicaoCriarMeta = components['schemas']['RequisicaoCriarMeta']

function lancarSeErro(resultado: { error?: unknown; response: Response }): void {
  if (resultado.error !== undefined) {
    throw toApiError(resultado.response.status, resultado.error)
  }
}

export async function listarBancos(): Promise<BancoResposta[]> {
  return expectOk(await api.GET('/api/bancos'))
}

export async function listarTitulares(incluirInativos = false): Promise<TitularResposta[]> {
  return expectOk(
    await api.GET('/api/titulares', { params: { query: { incluirInativos } } }),
  )
}

export async function criarTitular(body: RequisicaoCriarTitular): Promise<TitularResposta> {
  return expectOk(await api.POST('/api/titulares', { body }))
}

export async function editarTitular(
  id: string,
  body: RequisicaoEditarTitular,
): Promise<TitularResposta> {
  return expectOk(await api.PATCH('/api/titulares/{id}', { params: { path: { id } }, body }))
}

export async function obterConfiguracaoFinanceira(
  titularId: string | null = null,
): Promise<ConfiguracaoFinanceiraResposta> {
  return expectOk(
    await api.GET('/api/configuracao-financeira', {
      params: { query: titularId !== null && titularId !== '' ? { titularId } : {} },
    }),
  )
}

export async function salvarConfiguracaoFinanceira(
  titularId: string | null,
  body: RequisicaoAtualizarConfiguracaoFinanceira,
): Promise<ConfiguracaoFinanceiraResposta> {
  return expectOk(
    await api.PUT('/api/configuracao-financeira', {
      params: { query: titularId !== null && titularId !== '' ? { titularId } : {} },
      body,
    }),
  )
}

export async function removerOverrideConfiguracaoFinanceira(titularId: string): Promise<void> {
  const resultado = await api.DELETE('/api/configuracao-financeira', {
    params: { query: { titularId } },
  })
  lancarSeErro(resultado)
}

export async function listarContas(incluirInativas = false): Promise<ContaResposta[]> {
  return expectOk(
    await api.GET('/api/contas', { params: { query: { incluirInativas } } }),
  )
}

export async function criarConta(body: RequisicaoCriarConta): Promise<ContaResposta> {
  return expectOk(await api.POST('/api/contas', { body }))
}

export async function editarConta(id: string, body: RequisicaoEditarConta): Promise<ContaResposta> {
  return expectOk(await api.PATCH('/api/contas/{id}', { params: { path: { id } }, body }))
}

export async function removerConta(id: string): Promise<void> {
  const resultado = await api.DELETE('/api/contas/{id}', { params: { path: { id } } })
  lancarSeErro(resultado)
}

export async function listarCategorias(incluirInativas = false): Promise<CategoriaResposta[]> {
  return expectOk(
    await api.GET('/api/categorias', { params: { query: { incluirInativas } } }),
  )
}

export async function criarCategoria(body: RequisicaoCriarCategoria): Promise<CategoriaResposta> {
  return expectOk(await api.POST('/api/categorias', { body }))
}

export async function removerCategoria(id: string): Promise<void> {
  const resultado = await api.DELETE('/api/categorias/{id}', { params: { path: { id } } })
  lancarSeErro(resultado)
}

export async function listarRegras(incluirInativas = false): Promise<CategoriaRegraResposta[]> {
  return expectOk(
    await api.GET('/api/categorias/regras', { params: { query: { incluirInativas } } }),
  )
}

export async function criarRegra(
  body: RequisicaoCriarCategoriaRegra,
): Promise<CategoriaRegraResposta> {
  return expectOk(await api.POST('/api/categorias/regras', { body }))
}

export async function removerRegra(id: string): Promise<void> {
  const resultado = await api.DELETE('/api/categorias/regras/{id}', { params: { path: { id } } })
  lancarSeErro(resultado)
}

export async function listarRecorrencias(
  direcao?: DirecaoRecorrencia,
  incluirInativas = false,
): Promise<RecorrenciaResposta[]> {
  return expectOk(
    await api.GET('/api/recorrencias', {
      params: {
        query: {
          incluirInativas,
          ...(direcao !== undefined ? { direcao } : {}),
        },
      },
    }),
  )
}

export async function criarRecorrencia(
  body: RequisicaoCriarRecorrencia,
): Promise<RecorrenciaResposta> {
  return expectOk(await api.POST('/api/recorrencias', { body }))
}

export async function editarRecorrencia(
  id: string,
  body: RequisicaoEditarRecorrencia,
): Promise<RecorrenciaResposta> {
  return expectOk(await api.PATCH('/api/recorrencias/{id}', { params: { path: { id } }, body }))
}

export async function removerRecorrencia(id: string): Promise<void> {
  const resultado = await api.DELETE('/api/recorrencias/{id}', { params: { path: { id } } })
  lancarSeErro(resultado)
}

export async function listarOcorrenciasRecorrencia(
  id: string,
  meses = 12,
  ate?: string,
): Promise<RespostaOcorrenciasRecorrencia> {
  return expectOk(
    await api.GET('/api/recorrencias/{id}/ocorrencias', {
      params: {
        path: { id },
        query: { meses, ...(ate !== undefined && ate !== '' ? { ate } : {}) },
      },
    }),
  )
}

export async function vincularTransacaoRecorrencia(
  recorrenciaId: string,
  body: RequisicaoVincularTransacaoRecorrencia,
): Promise<void> {
  const resultado = await api.POST('/api/recorrencias/{id}/vinculos', {
    params: { path: { id: recorrenciaId } },
    body,
  })
  lancarSeErro(resultado)
}

export async function desvincularTransacaoRecorrencia(
  recorrenciaId: string,
  transacaoId: string,
): Promise<void> {
  const resultado = await api.DELETE('/api/recorrencias/{id}/vinculos/{transacaoId}', {
    params: { path: { id: recorrenciaId, transacaoId } },
  })
  lancarSeErro(resultado)
}

export async function justificarRecorrencia(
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

export async function removerJustificativaRecorrencia(
  recorrenciaId: string,
  competencia: string,
  tipo: TipoJustificativaRecorrencia,
): Promise<void> {
  const resultado = await api.DELETE('/api/recorrencias/{id}/justificativas/{competencia}', {
    params: { path: { id: recorrenciaId, competencia }, query: { tipo } },
  })
  lancarSeErro(resultado)
}

export async function buscarTransacoesParaRecorrencia(params: {
  busca?: string
  competencia?: string
  contaId?: string
  apenasSemRecorrencia?: boolean
}): Promise<TransacaoParaVinculo[]> {
  const pagina = expectOk(
    await api.GET('/api/transacoes', {
      params: {
        query: {
          ...(params.busca !== undefined && params.busca.trim() !== ''
            ? { busca: params.busca.trim() }
            : {}),
          ...(params.competencia !== undefined && params.competencia !== ''
            ? { competencia: params.competencia }
            : {}),
          ...(params.contaId !== undefined && params.contaId !== ''
            ? { contaId: params.contaId }
            : {}),
          ...(params.apenasSemRecorrencia === true ? { apenasSemRecorrencia: true } : {}),
          pagina: 1,
          tamanhoPagina: 25,
        },
      },
    }),
  )
  return pagina.itens
}

export async function listarPrevistos(): Promise<LancamentoPrevistoResposta[]> {
  return expectOk(await api.GET('/api/previstos'))
}

export async function criarPrevisto(
  body: RequisicaoCriarLancamentoPrevisto,
): Promise<LancamentoPrevistoResposta> {
  return expectOk(await api.POST('/api/previstos', { body }))
}

export async function removerPrevisto(id: string): Promise<void> {
  const resultado = await api.DELETE('/api/previstos/{id}', { params: { path: { id } } })
  lancarSeErro(resultado)
}

export async function listarOrcamentos(): Promise<OrcamentoResposta[]> {
  return expectOk(await api.GET('/api/orcamentos'))
}

export async function criarOrcamento(body: RequisicaoCriarOrcamento): Promise<OrcamentoResposta> {
  return expectOk(await api.POST('/api/orcamentos', { body }))
}

export async function removerOrcamento(id: string): Promise<void> {
  const resultado = await api.DELETE('/api/orcamentos/{id}', { params: { path: { id } } })
  lancarSeErro(resultado)
}

export async function listarMetas(): Promise<MetaResposta[]> {
  return expectOk(
    await api.GET('/api/metas', { params: { query: { incluirInativas: false } } }),
  )
}

export async function criarMeta(body: RequisicaoCriarMeta): Promise<MetaResposta> {
  return expectOk(await api.POST('/api/metas', { body }))
}

export async function removerMeta(id: string): Promise<void> {
  const resultado = await api.DELETE('/api/metas/{id}', { params: { path: { id } } })
  lancarSeErro(resultado)
}
