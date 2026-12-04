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

/**
 * Desloca uma competência válida `AAAA-MM` em `deltaMeses` meses (ex.: `-1` ou `+1`).
 * Devolve `null` caso a entrada seja inválida; nunca decide competência corrente.
 */
export function deslocarCompetencia(value: string, deltaMeses: number): string | null {
  const parts = parseCompetencia(value)
  if (!parts || !Number.isInteger(deltaMeses)) {
    return null
  }

  const totalMeses = parts.ano * 12 + (parts.mes - 1) + deltaMeses
  if (totalMeses < 0) {
    return null
  }

  const novoAno = Math.floor(totalMeses / 12)
  const novoMes = (totalMeses % 12) + 1
  if (novoAno < 1 || novoAno > 9999) {
    return null
  }

  return `${String(novoAno).padStart(4, '0')}-${String(novoMes).padStart(2, '0')}`
}
