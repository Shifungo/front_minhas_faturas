import { z } from 'zod'

/**
 * Validação dos formulários do consultor.
 *
 * Dinheiro usa `zod` com coerção explícita para número e no máximo duas casas
 * decimais (`docs/08-frontend.md` §6, regra 4). A validação só garante que o
 * payload está bem formado; o veredito, o comprometimento da renda e as
 * alternativas continuam sendo decididos pela API (§9, regra 8).
 */

const VALOR_PATTERN = /^\d{1,9}(?:[.,]\d{1,2})?$/
const PARCELAS_PATTERN = /^\d{1,2}$/
const COMPETENCIA_PATTERN = /^\d{4}-\d{2}$/

export const PARCELAS_MINIMAS = 1
export const PARCELAS_MAXIMAS = 48

export const esquemaSimulacao = z.object({
  descricao: z.string().trim().max(200, 'Use no máximo 200 caracteres.'),
  valorTotal: z
    .string()
    .trim()
    .min(1, 'Informe o valor total.')
    .regex(VALOR_PATTERN, 'Use no máximo duas casas decimais.')
    .transform((texto) => Number(texto.replace(',', '.')))
    .refine((valor) => Number.isFinite(valor) && valor > 0, 'O valor deve ser maior que zero.'),
  numParcelas: z
    .string()
    .trim()
    .min(1, 'Informe o número de parcelas.')
    .regex(PARCELAS_PATTERN, 'Informe um número inteiro de parcelas.')
    .transform((texto) => Number(texto))
    .refine(
      (parcelas) => parcelas >= PARCELAS_MINIMAS && parcelas <= PARCELAS_MAXIMAS,
      `Escolha entre ${PARCELAS_MINIMAS} e ${PARCELAS_MAXIMAS} parcelas.`,
    ),
  competenciaInicio: z
    .string()
    .refine(
      (valor) => valor === '' || COMPETENCIA_PATTERN.test(valor),
      'Informe a competência no formato AAAA-MM.',
    ),
})

export type SimulacaoValidada = z.infer<typeof esquemaSimulacao>

export const PERGUNTA_MINIMA = 5
export const PERGUNTA_MAXIMA = 500

export const esquemaConsulta = z.object({
  pergunta: z
    .string()
    .trim()
    .min(PERGUNTA_MINIMA, `Escreva pelo menos ${PERGUNTA_MINIMA} caracteres.`)
    .max(PERGUNTA_MAXIMA, `Use no máximo ${PERGUNTA_MAXIMA} caracteres.`),
})

export type ConsultaValidada = z.infer<typeof esquemaConsulta>

/** Primeira mensagem de cada campo, pronta para exibir abaixo do input. */
export function mensagensDeErro(erro: z.ZodError): Record<string, string> {
  const mensagens: Record<string, string> = {}

  for (const problema of erro.issues) {
    const campo = problema.path[0]
    if (typeof campo === 'string' && mensagens[campo] === undefined) {
      mensagens[campo] = problema.message
    }
  }

  return mensagens
}
