import { describe, expect, it } from 'vitest'
import { formatCurrency } from '@/lib/money'

describe('formatCurrency', () => {
  it('formats a decimal as Brazilian currency', () => {
    expect(formatCurrency(1234.5).replace(/\s/g, ' ')).toBe('R$ 1.234,50')
  })

  it('formats zero', () => {
    expect(formatCurrency(0).replace(/\s/g, ' ')).toBe('R$ 0,00')
  })
})
