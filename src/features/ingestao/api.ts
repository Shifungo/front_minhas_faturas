import { API_BASE_URL, api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'
import { getSessionToken } from '@/lib/api/session'
import { toApiError } from '@/lib/problem-details'


/**
 * Chamadas HTTP da feature de ingestão (`docs/04-api.md` §4.1 e §4.2).
 *
 * Todo acesso à API mora aqui, tipado pelo `schema.d.ts`
 * (`docs/08-frontend.md` §6, regra 2). O único `fetch` cru é o passo 2 do
 * upload, cujo destino é o storage, não a API.
 */

export type ArquivoResumido = components['schemas']['ArquivoResumido']
export type PaginaArquivos = components['schemas']['PaginaArquivos']
export type DocumentoResumido = components['schemas']['DocumentoResumido']
export type DocumentoDetalhado = components['schemas']['DocumentoDetalhado']
export type PaginaDocumentos = components['schemas']['PaginaDocumentos']
export type RequisicaoEditarDocumento = components['schemas']['RequisicaoEditarDocumento']
export type ResumoCompetenciaItem = components['schemas']['ResumoCompetenciaItem']
export type RespostaResumoCompetencias = components['schemas']['RespostaResumoCompetencias']
export type ContaCobertura = components['schemas']['ContaCobertura']
export type ContaUpload = components['schemas']['ContaResposta']
export type RespostaCobertura = components['schemas']['RespostaCobertura']
export type RequisicaoUrlUpload = components['schemas']['RequisicaoUrlUpload']
export type RespostaUrlUpload = components['schemas']['RespostaUrlUpload']
export type RequisicaoConfirmacaoUpload = components['schemas']['RequisicaoConfirmacaoUpload']
export type RespostaConfirmacaoUpload = components['schemas']['RespostaConfirmacaoUpload']
export type RequisicaoReprocessarArquivo = components['schemas']['RequisicaoReprocessarArquivo']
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

/** Lista paginada dos arquivos do usuário autenticado, opcionalmente filtrados por competência. */
export async function listarArquivos(
  pagina: number,
  tamanhoPagina: number,
  competencia?: string | null,
): Promise<PaginaArquivos> {
  const resultado = await api.GET('/api/arquivos', {
    params: {
      query: {
        pagina,
        tamanhoPagina,
        ...(competencia !== undefined && competencia !== null && competencia !== ''
          ? { competencia }
          : {}),
      },
    },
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
 * Passo 2 do upload: envia os bytes direto para a URL devolvida pela API.
 *
 * - Para URLs absolutas (Azure Blob / Azurite SAS), o token da sessão nunca
 *   acompanha a requisição: a autorização é o próprio SAS (`docs/08-frontend.md` §5.4).
 * - Para rotas internas relativas (`/api/arquivos/conteudo/...`, usadas quando
 *   `Storage:Provider = Filesystem` na VPS single-user), resolve contra
 *   `API_BASE_URL` ou `window.location.origin` (quando `VITE_API_URL` é vazio
 *   em produção na mesma origem) e anexa `Authorization: Bearer <token>`.
 */
export async function enviarArquivo(url: RespostaUrlUpload, arquivo: File): Promise<void> {
  const ehRotaInterna = url.uploadUrl.startsWith('/')
  const base =
    API_BASE_URL ||
    (typeof window !== 'undefined' ? window.location.origin : 'http://localhost')
  const destino = ehRotaInterna ? new URL(url.uploadUrl, base).toString() : url.uploadUrl

  const cabecalhos = new Headers(url.cabecalhos)
  if (ehRotaInterna) {
    const token = getSessionToken()
    if (token) {
      cabecalhos.set('Authorization', `Bearer ${token}`)
    }
  }

  const resposta = await fetch(destino, {
    method: url.metodo,
    headers: cabecalhos,
    body: arquivo,
    ...(ehRotaInterna ? { credentials: 'include' as const } : {}),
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
export async function reprocessarArquivo(
  id: string,
  substituirDocumento = false,
): Promise<RespostaConfirmacaoUpload> {
  return expectOk(
    await api.POST('/api/arquivos/{id}/reprocessar', {
      params: { path: { id } },
      body: { substituirDocumento },
    }),
  )
}

/** Registra a dispensa de um documento esperado para conta/competência (204). */
export async function dispensarDocumento(requisicao: RequisicaoDispensa): Promise<void> {
  const resultado = await api.POST('/api/ingestao/cobertura/dispensar', { body: requisicao })

  if (resultado.error !== undefined) {
    throw toApiError(resultado.response.status, resultado.error)
  }
}

/** Lista paginada dos documentos importados (`GET /api/documentos`). */
export async function listarDocumentos(
  pagina: number,
  tamanhoPagina: number,
  competencia: string | null,
): Promise<PaginaDocumentos> {
  return expectOk(
    await api.GET('/api/documentos', {
      params: {
        query: {
          pagina,
          tamanhoPagina,
          ...(competencia !== null && competencia !== '' ? { competencia } : {}),
        },
      },
    }),
  )
}

/** Remove um documento e suas transações mantendo o arquivo original (`DELETE /api/documentos/{id}`). */
export async function removerDocumento(id: string): Promise<void> {
  const resultado = await api.DELETE('/api/documentos/{id}', {
    params: { path: { id } },
  })

  if (resultado.error !== undefined) {
    throw toApiError(resultado.response.status, resultado.error)
  }
}

/** Obtém um documento e suas transações (`GET /api/documentos/{id}`). */
export async function obterDocumento(id: string): Promise<DocumentoDetalhado> {
  return expectOk(
    await api.GET('/api/documentos/{id}', {
      params: { path: { id } },
    }),
  )
}

/** Corrige conta e/ou competência de um documento (`PATCH /api/documentos/{id}`). */
export async function editarDocumento(
  id: string,
  requisicao: RequisicaoEditarDocumento,
): Promise<DocumentoResumido> {
  return expectOk(
    await api.PATCH('/api/documentos/{id}', {
      params: { path: { id } },
      body: requisicao,
    }),
  )
}

/** Lista o resumo de progresso mês a mês (`GET /api/documentos/competencias`). */
export async function listarResumoCompetencias(
  limite = 12,
): Promise<RespostaResumoCompetencias> {
  return expectOk(
    await api.GET('/api/documentos/competencias', {
      params: { query: { limite } },
    }),
  )
}

/** Baixa o arquivo original vinculado ao documento (`GET /api/arquivos/{id}/conteudo`). */
export async function baixarArquivoOriginal(
  arquivoId: string,
  nomeArquivo?: string | null,
): Promise<void> {
  const base =
    API_BASE_URL ||
    (typeof window !== 'undefined' ? window.location.origin : 'http://localhost')
  const url = new URL(`/api/arquivos/${encodeURIComponent(arquivoId)}/conteudo`, base).toString()

  const cabecalhos = new Headers()
  const token = getSessionToken()
  if (token) {
    cabecalhos.set('Authorization', `Bearer ${token}`)
  }

  const resposta = await fetch(url, {
    method: 'GET',
    headers: cabecalhos,
    credentials: 'include',
  })

  if (!resposta.ok) {
    throw toApiError(resposta.status, await lerCorpoSeguro(resposta))
  }

  const blob = await resposta.blob()
  const objectUrl = URL.createObjectURL(blob)
  try {
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = nomeArquivo && nomeArquivo.trim() !== '' ? nomeArquivo : `arquivo-${arquivoId}`
    document.body.appendChild(link)
    link.click()
    link.remove()
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

async function lerCorpoSeguro(resposta: Response): Promise<unknown> {
  try {
    return await resposta.json()
  } catch {
    return null
  }
}
