const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

/**
 * Formats a value already calculated by the API. Never performs arithmetic.
 */
export function formatCurrency(value: number): string {
  return brlFormatter.format(value)
}
