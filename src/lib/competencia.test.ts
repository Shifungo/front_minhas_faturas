import { describe, expect, it } from 'vitest'
import { formatCompetencia, isCompetencia, parseCompetencia } from '@/lib/competencia'

describe('competencia', () => {
  it('decompõe AAAA-MM válido', () => {
    expect(parseCompetencia('2026-03')).toEqual({ ano: 2026, mes: 3 })
    expect(parseCompetencia(' 2026-12 ')).toEqual({ ano: 2026, mes: 12 })
  })

  it('rejeita formatos e meses inválidos', () => {
    expect(parseCompetencia('2026-13')).toBeNull()
    expect(parseCompetencia('2026-00')).toBeNull()
    expect(isCompetencia('03/2026')).toBe(false)
    expect(isCompetencia('')).toBe(false)
  })

  it('formata para MM/AAAA', () => {
    expect(formatCompetencia('2026-03')).toBe('03/2026')
    expect(formatCompetencia('2026-11')).toBe('11/2026')
    expect(formatCompetencia('invalida')).toBe('invalida')
  })
})
