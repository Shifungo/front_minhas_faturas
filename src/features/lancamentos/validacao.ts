import { z } from 'zod'

/**
 * Validação dos formulários de lançamento.
 *
 * Dinheiro usa `zod` com coerção explícita para número e no máximo duas casas
 * decimais (`docs/08-frontend.md` §6, regra 4). A validação só garante que o
 * payload está bem formado; faixa de valor, duplicidade e regra de negócio
 * continuam sendo decididas pela API.
 */

const VALOR_PATTERN = /^\d{1,9}(?:[.,]\d{1,2})?$/
const DATA_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export const esquemaLancamento = z.object({
  contaId: z.string().min(1, 'Selecione a conta.'),
  categoriaId: z.string(),
  data: z.string().regex(DATA_PATTERN, 'Informe a data do lançamento.'),
  valor: z
    .string()
    .trim()
    .min(1, 'Informe o valor.')
    .regex(VALOR_PATTERN, 'Use no máximo duas casas decimais.')
    .transform((texto) => Number(texto.replace(',', '.')))
    .refine((valor) => Number.isFinite(valor) && valor > 0, 'O valor deve ser maior que zero.'),
  estabelecimento: z.string(),
  formaPagamento: z.string(),
  observacao: z.string(),
})

export type LancamentoValidado = z.infer<typeof esquemaLancamento>

export const esquemaEdicao = z.object({
  estabelecimento: z.string().trim().min(1, 'Informe o estabelecimento.'),
  categoriaId: z.string(),
  formaPagamento: z.string(),
  observacao: z.string(),
})

export type EdicaoValidada = z.infer<typeof esquemaEdicao>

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
