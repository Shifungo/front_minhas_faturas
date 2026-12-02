import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'
import { toApiError } from '@/lib/problem-details'
import { API_BASE_URL } from '@/lib/api/client'


/**
 * Chamadas HTTP da feature de ingestão (`docs/04-api.md` §4.1 e §4.2).
 *
 * Todo acesso à API mora aqui, tipado pelo `schema.d.ts`
 * (`docs/08-frontend.md` §6, regra 2). O único `fetch` cru é o passo 2 do
 * upload, cujo destino é o storage, não a API.
 */

export type ArquivoResumido = components['schemas']['ArquivoResumido']
export type PaginaArquivos = components['schemas']['PaginaArquivos']
export type ContaCobertura = components['schemas']['ContaCobertura']
export type ContaUpload = components['schemas']['ContaResposta']
export type RespostaCobertura = components['schemas']['RespostaCobertura']
export type RequisicaoUrlUpload = components['schemas']['RequisicaoUrlUpload']
export type RespostaUrlUpload = components['schemas']['RespostaUrlUpload']
export type RequisicaoConfirmacaoUpload = components['schemas']['RequisicaoConfirmacaoUpload']
export type RespostaConfirmacaoUpload = components['schemas']['RespostaConfirmacaoUpload']
export type RequisicaoDispensa = components['schemas']['RequisicaoDispensa']

/** Tamanho de página usado pela lista de arquivos. */
export const TAMANHO_PAGINA_ARQUIVOS = 20

/** Contas ativas do usuário para o seletor de upload (`GET /api/contas`). */
export async function listarContasAtivas(): Promise<ContaUpload[]> {
  return expectOk(
    await api.GET('/api/contas', { params: { query: { incluirInativas: false } } }),
  )
}

/** Cobertura de documentos da competência; sem valor, a API decide o mês. */
export async function obterCobertura(competencia: string | null): Promise<RespostaCobertura> {
  const resultado = await api.GET('/api/ingestao/cobertura', {
    params: { query: competencia === null ? {} : { competencia } },
  })

  return expectOk(resultado)
}

/** Lista paginada dos arquivos do usuário autenticado. */
export async function listarArquivos(
  pagina: number,
  tamanhoPagina: number,
): Promise<PaginaArquivos> {
  const resultado = await api.GET('/api/arquivos', {
    params: { query: { pagina, tamanhoPagina } },
  })

  return expectOk(resultado)
}

/** Passo 1 do upload: reserva o arquivo e devolve a URL assinada. */
export async function solicitarUrlUpload(
  requisicao: RequisicaoUrlUpload,
): Promise<RespostaUrlUpload> {
  return expectOk(await api.POST('/api/arquivos/upload-url', { body: requisicao }))
}

/**
 * Passo 2 do upload: envia os bytes direto para a URL assinada.
 *
 * Usa `fetch` cru porque o destino é o storage (Azurite em desenvolvimento,
 * Azure Blob em produção), não a API. O token da sessão nunca acompanha esta
 * requisição: a autorização é o próprio SAS
 * (`docs/08-frontend.md` §5.4 — nenhum upload passa pelo host do frontend).
 */
export async function enviarArquivo(url: RespostaUrlUpload, arquivo: File): Promise<void> {
  const destino = new URL(url.uploadUrl, API_BASE_URL).toString()
  const resposta = await fetch(destino, {
    method: url.metodo,
    headers: url.cabecalhos,
    body: arquivo,
  })

  if (!resposta.ok) {
    throw toApiError(resposta.status, await lerCorpoSeguro(resposta))
  }
}

/** Passo 3 do upload: confirma o envio e enfileira o processamento (202). */
export async function confirmarUpload(
  requisicao: RequisicaoConfirmacaoUpload,
): Promise<RespostaConfirmacaoUpload> {
  return expectOk(await api.POST('/api/arquivos', { body: requisicao }))
}

/** Devolve um arquivo em `Falha`/`Processado` à fila (202). */
export async function reprocessarArquivo(id: string): Promise<RespostaConfirmacaoUpload> {
  return expectOk(
    await api.POST('/api/arquivos/{id}/reprocessar', { params: { path: { id } } }),
  )
}

/** Registra a dispensa de um documento esperado para conta/competência (204). */
export async function dispensarDocumento(requisicao: RequisicaoDispensa): Promise<void> {
  const resultado = await api.POST('/api/ingestao/cobertura/dispensar', { body: requisicao })

  if (resultado.error !== undefined) {
    throw toApiError(resultado.response.status, resultado.error)
  }
}

async function lerCorpoSeguro(resposta: Response): Promise<unknown> {
  try {
    return await resposta.json()
  } catch {
    return null
  }
}
