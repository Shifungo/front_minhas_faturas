import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { clearSession, setSessionToken } from '@/lib/api/session'
import { isApiError } from '@/lib/problem-details'

/**
 * O cliente da API captura `globalThis.fetch` na criação do módulo; por isso o
 * mock é instalado antes do `import()` dinâmico e o módulo é reaproveitado
 * entre os casos.
 */

const fetchMock = vi.fn()

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function problemaResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  })
}

function requisicaoDaChamada(indice = 0): Request {
  return fetchMock.mock.calls[indice][0] as Request
}

let ingestao: typeof import('@/features/ingestao/api')

beforeAll(async () => {
  vi.stubGlobal('fetch', fetchMock)
  ingestao = await import('@/features/ingestao/api')
})

afterEach(() => {
  fetchMock.mockReset()
  clearSession()
})

afterAll(() => {
  vi.unstubAllGlobals()
})

describe('obterCobertura', () => {
  it('envia a competência como query string', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        competencia: '2026-03',
        cobertura: 0.5,
        esperados: [],
        recebidos: [],
        faltantes: [],
      }),
    )

    const cobertura = await ingestao.obterCobertura('2026-03')

    expect(cobertura.cobertura).toBe(0.5)
    expect(requisicaoDaChamada().url).toBe(
      'http://localhost:5220/api/ingestao/cobertura?competencia=2026-03',
    )
  })

  it('omite a competência quando a API deve decidir', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        competencia: '2026-11',
        cobertura: 1,
        esperados: [],
        recebidos: [],
        faltantes: [],
      }),
    )

    await ingestao.obterCobertura(null)

    expect(requisicaoDaChamada().url).toBe('http://localhost:5220/api/ingestao/cobertura')
  })
})

describe('listarArquivos', () => {
  it('envia página e tamanho de página', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ itens: [], pagina: 2, tamanhoPagina: 20, total: 0 }),
    )

    await ingestao.listarArquivos(2, 20)

    expect(requisicaoDaChamada().url).toBe(
      'http://localhost:5220/api/arquivos?pagina=2&tamanhoPagina=20',
    )
  })
})

describe('enviarArquivo', () => {
  const urlAssinada: import('@/features/ingestao/api').RespostaUrlUpload = {
    arquivoId: 'e2bd6f22-0000-0000-0000-000000000000',
    storageKey: 'usuarios/1/arquivos/2/fatura.pdf',
    uploadUrl: 'http://127.0.0.1:10010/devstoreaccount1/documentos/fatura.pdf?sig=abc',
    metodo: 'PUT',
    cabecalhos: {
      'x-ms-blob-type': 'BlockBlob',
      'Content-Type': 'application/pdf',
    },
    expiraEm: '2026-11-13T02:45:00Z',
  }

  it('envia os bytes direto para o storage, sem o token da sessão', async () => {
    setSessionToken('token-dev')
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }))

    const arquivo = new File([new Uint8Array(32)], 'fatura.pdf', { type: 'application/pdf' })
    await ingestao.enviarArquivo(urlAssinada, arquivo)

    // O passo 2 usa `fetch` cru (URL + init), não o cliente tipado da API.
    const [destino, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    const cabecalhos = new Headers(init.headers)

    expect(destino).toBe(urlAssinada.uploadUrl)
    expect(init.method).toBe('PUT')
    expect(cabecalhos.get('x-ms-blob-type')).toBe('BlockBlob')
    expect(cabecalhos.has('Authorization')).toBe(false)
  })

  it('converte falha do storage em ApiError', async () => {
    fetchMock.mockResolvedValue(
      problemaResponse({ title: 'Assinatura inválida', detail: 'SAS expirado.' }, 403),
    )

    const arquivo = new File([new Uint8Array(8)], 'fatura.pdf', { type: 'application/pdf' })
    let capturado: unknown

    try {
      await ingestao.enviarArquivo(urlAssinada, arquivo)
    } catch (erro) {
      capturado = erro
    }

    expect(isApiError(capturado)).toBe(true)
    expect(isApiError(capturado) ? capturado.status : 0).toBe(403)
    expect(isApiError(capturado) ? capturado.detail : null).toBe('SAS expirado.')
  })
})

describe('dispensarDocumento', () => {
  it('aceita 204 sem corpo', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    await expect(
      ingestao.dispensarDocumento({
        contaId: 'conta-1',
        competencia: '2026-03',
        motivo: null,
      }),
    ).resolves.toBeUndefined()

    expect(requisicaoDaChamada().url).toBe(
      'http://localhost:5220/api/ingestao/cobertura/dispensar',
    )
  })

  it('propaga o detail do 422', async () => {
    fetchMock.mockResolvedValue(
      problemaResponse({ title: 'Regra violada', detail: 'Competência fechada.' }, 422),
    )

    let capturado: unknown

    try {
      await ingestao.dispensarDocumento({
        contaId: 'conta-1',
        competencia: '2026-03',
        motivo: null,
      })
    } catch (erro) {
      capturado = erro
    }

    expect(isApiError(capturado) ? capturado.detail : null).toBe('Competência fechada.')
  })
})
