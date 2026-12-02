import { describe, expect, it } from 'vitest'
import { isApiError, problemDetailText, toApiError } from '@/lib/problem-details'

describe('toApiError', () => {
  it('lê detail, status, title e traceId de um 422', () => {
    const error = toApiError(422, {
      type: 'https://httpstatuses.io/422',
      title: 'Regra de negócio violada',
      status: 422,
      detail: 'A competência já está fechada.',
      traceId: 'trace-123',
    })

    expect(error.status).toBe(422)
    expect(error.title).toBe('Regra de negócio violada')
    expect(error.detail).toBe('A competência já está fechada.')
    expect(error.traceId).toBe('trace-123')
    expect(problemDetailText(error)).toBe('A competência já está fechada.')
  })

  it('mapeia errors por campo em um 400', () => {
    const error = toApiError(400, {
      title: 'Dados inválidos',
      errors: {
        valor: ['O valor deve ser maior que zero.'],
        data: ['', 'Data inválida.'],
      },
    })

    expect(error.fieldErrors).toEqual({
      valor: ['O valor deve ser maior que zero.'],
      data: ['Data inválida.'],
    })
    expect(error.detail).toBeNull()
    expect(problemDetailText(error)).toBe('Dados inválidos')
  })

  it('degrada com texto padrão quando o corpo vem vazio ou inválido', () => {
    const error = toApiError(503, null)

    expect(error.detail).toBeNull()
    expect(error.traceId).toBeNull()
    expect(error.fieldErrors).toEqual({})
    expect(problemDetailText(error).length).toBeGreaterThan(0)
    expect(isApiError(error)).toBe(true)
  })

  it('ignora errors que não são listas de texto', () => {
    const error = toApiError(400, { errors: { contaId: 'não é lista', valor: [42] } })

    expect(error.fieldErrors).toEqual({})
  })
})
