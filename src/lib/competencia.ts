/**
 * Leitura e formatação de competência (`AAAA-MM`).
 *
 * Apenas interpreta e formata o valor que veio da URL ou da API; a competência
 * efetiva, a cobertura e qualquer agregação são decididas pelo backend
 * (`docs/08-frontend.md` §9, regra 8).
 */

const COMPETENCIA_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/

export interface CompetenciaParts {
  readonly ano: number
  readonly mes: number
}

/** Decompõe `AAAA-MM`; devolve `null` para qualquer outro formato. */
export function parseCompetencia(value: string): CompetenciaParts | null {
  const match = COMPETENCIA_PATTERN.exec(value.trim())
  if (!match) {
    return null
  }

  return {
    ano: Number.parseInt(match[1], 10),
    mes: Number.parseInt(match[2], 10),
  }
}

export function isCompetencia(value: string): boolean {
  return COMPETENCIA_PATTERN.test(value.trim())
}

/** Formata para exibição: `2026-03` → `03/2026`. */
export function formatCompetencia(value: string): string {
  const parts = parseCompetencia(value)
  if (!parts) {
    return value
  }

  return `${String(parts.mes).padStart(2, '0')}/${parts.ano}`
}
