import type { components } from '@/lib/api/schema'

/** Formato de erro devolvido pela API (`ProblemDetails` do ASP.NET Core). */
export type ProblemDetails = components['schemas']['ProblemDetails']

/** Mensagens de validação por campo, como em `errors` de um `400`. */
export type FieldErrors = Readonly<Record<string, readonly string[]>>

/**
 * Erro normalizado de uma resposta da API.
 *
 * Concentra tudo que a UI precisa exibir: `detail` para regra de negócio (`422`),
 * `fieldErrors` para formulários (`400`) e `traceId` para suporte (`ErrorState`).
 */
export interface ApiError {
  readonly status: number
  readonly title: string
  readonly detail: string | null
  readonly traceId: string | null
  readonly fieldErrors: FieldErrors
  readonly problem: ProblemDetails
}

const DEFAULT_TITLE = 'Não foi possível concluir a solicitação'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readText(source: Record<string, unknown>, key: string): string | null {
  const value = source[key]
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : null
  }
  if (typeof value === 'number') {
    return String(value)
  }
  return null
}

function readFieldErrors(source: Record<string, unknown>): FieldErrors {
  const raw = source.errors
  if (!isRecord(raw)) {
    return {}
  }

  const fieldErrors: Record<string, readonly string[]> = {}
  for (const [field, messages] of Object.entries(raw)) {
    if (!Array.isArray(messages)) {
      continue
    }

    const valid = messages.filter(
      (message): message is string => typeof message === 'string' && message.trim().length > 0,
    )
    if (valid.length > 0) {
      fieldErrors[field] = valid
    }
  }

  return fieldErrors
}

/** Converte o corpo de uma resposta de erro em {@link ApiError}. Aceita corpo vazio ou inválido. */
export function toApiError(status: number, body: unknown): ApiError {
  const source = isRecord(body) ? body : {}

  return {
    status,
    title: readText(source, 'title') ?? DEFAULT_TITLE,
    detail: readText(source, 'detail'),
    traceId: readText(source, 'traceId'),
    fieldErrors: readFieldErrors(source),
    problem: source as ProblemDetails,
  }
}

/** Texto pronto para exibição: `detail` quando existir, senão `title`. */
export function problemDetailText(error: ApiError): string {
  return error.detail ?? error.title
}

export function isApiError(value: unknown): value is ApiError {
  return (
    isRecord(value) &&
    typeof value.status === 'number' &&
    typeof value.title === 'string' &&
    typeof value.detail !== 'undefined' &&
    typeof value.fieldErrors === 'object'
  )
}
