import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'
import { toApiError } from '@/lib/problem-details'

/**
 * Chamadas HTTP de cadastros da tela de configurações (`docs/04-api.md` §4.8).
 * Todos os tipos vêm de `schema.d.ts` (`docs/08-frontend.md` §6, regra 2).
 */

export type BancoResposta = components['schemas']['BancoResposta']
export type TitularResposta = components['schemas']['TitularResposta']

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

export type DespesaRecorrenteResposta = components['schemas']['DespesaRecorrenteResposta']
export type RequisicaoCriarDespesaRecorrente =
  components['schemas']['RequisicaoCriarDespesaRecorrente']

export type ReceitaRecorrenteResposta = components['schemas']['ReceitaRecorrenteResposta']
export type RequisicaoCriarReceitaRecorrente =
  components['schemas']['RequisicaoCriarReceitaRecorrente']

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

export async function listarTitulares(): Promise<TitularResposta[]> {
  return expectOk(await api.GET('/api/titulares'))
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

export async function listarDespesasRecorrentes(): Promise<DespesaRecorrenteResposta[]> {
  return expectOk(
    await api.GET('/api/recorrentes/despesas', { params: { query: { incluirInativas: false } } }),
  )
}

export async function criarDespesaRecorrente(
  body: RequisicaoCriarDespesaRecorrente,
): Promise<DespesaRecorrenteResposta> {
  return expectOk(await api.POST('/api/recorrentes/despesas', { body }))
}

export async function removerDespesaRecorrente(id: string): Promise<void> {
  const resultado = await api.DELETE('/api/recorrentes/despesas/{id}', {
    params: { path: { id } },
  })
  lancarSeErro(resultado)
}

export async function listarReceitasRecorrentes(): Promise<ReceitaRecorrenteResposta[]> {
  return expectOk(
    await api.GET('/api/recorrentes/receitas', { params: { query: { incluirInativas: false } } }),
  )
}

export async function criarReceitaRecorrente(
  body: RequisicaoCriarReceitaRecorrente,
): Promise<ReceitaRecorrenteResposta> {
  return expectOk(await api.POST('/api/recorrentes/receitas', { body }))
}

export async function removerReceitaRecorrente(id: string): Promise<void> {
  const resultado = await api.DELETE('/api/recorrentes/receitas/{id}', {
    params: { path: { id } },
  })
  lancarSeErro(resultado)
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
