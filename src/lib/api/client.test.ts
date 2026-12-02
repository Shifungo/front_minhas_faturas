import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApiClient, expectOk, onUnauthorized } from '@/lib/api/client'
import { clearSession, getSessionToken, setSessionToken } from '@/lib/api/session'
import { isApiError } from '@/lib/problem-details'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('createApiClient', () => {
  afterEach(() => {
    clearSession()
  })

  it('injeta Authorization: Bearer quando há sessão', async () => {
    setSessionToken('token-dev')
    const fetchMock = vi.fn(async (_request: Request) => jsonResponse({ ok: true }))
    const client = createApiClient({ baseUrl: 'http://api.test', fetch: fetchMock })

    await client.GET('/api/eu')

    expect(fetchMock).toHaveBeenCalledOnce()
    const [request] = fetchMock.mock.calls[0]
    expect(request.headers.get('Authorization')).toBe('Bearer token-dev')
  })

  it('não injeta Authorization sem sessão', async () => {
    const fetchMock = vi.fn(async (_request: Request) => jsonResponse({ ok: true }))
    const client = createApiClient({ baseUrl: 'http://api.test', fetch: fetchMock })

    await client.GET('/api/eu')

    const [request] = fetchMock.mock.calls[0]
    expect(request.headers.has('Authorization')).toBe(false)
  })

  it('descarta a sessão e avisa a guarda em 401', async () => {
    setSessionToken('token-dev')
    const listener = vi.fn()
    const unsubscribe = onUnauthorized(listener)
    const fetchMock = vi.fn(async (_request: Request) => jsonResponse({ title: 'Não autenticado' }, 401))
    const client = createApiClient({ baseUrl: 'http://api.test', fetch: fetchMock })

    try {
      const result = await client.GET('/api/eu')

      expect(result.response.status).toBe(401)
      expect(getSessionToken()).toBeNull()
      expect(listener).toHaveBeenCalledOnce()
    } finally {
      unsubscribe()
    }
  })
})

describe('expectOk', () => {
  it('devolve o dado quando a resposta tem sucesso', () => {
    const data = expectOk({ data: { nome: 'Ana' }, response: jsonResponse({ nome: 'Ana' }) })

    expect(data).toEqual({ nome: 'Ana' })
  })

  it('lança ApiError com o detail do ProblemDetails', () => {
    let caught: unknown
    try {
      expectOk({
        error: { title: 'Regra violada', detail: 'A competência já está fechada.' },
        response: jsonResponse({}, 422),
      })
    } catch (error) {
      caught = error
    }

    expect(isApiError(caught)).toBe(true)
    expect(isApiError(caught) ? caught.detail : null).toBe('A competência já está fechada.')
    expect(isApiError(caught) ? caught.status : 0).toBe(422)
  })
})
