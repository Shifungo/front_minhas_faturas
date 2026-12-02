import { z } from 'zod'

/**
 * Validação do formulário de compra parcelada.
 *
 * Dinheiro usa coerção explícita para número e no máximo duas casas decimais
 * (`docs/08-frontend.md` §6, regra 4). As faixas espelham o domínio
 * (`Compra.TotalMinimoParcelas`/`TotalMaximoParcelas` e o tamanho máximo do
 * estabelecimento), mas quem decide se a compra cabe no orçamento é a API
 * (§9, regra 8).
 */

const VALOR_PATTERN = /^\d{1,9}(?:[.,]\d{1,2})?$/
const DATA_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const COMPETENCIA_PATTERN = /^\d{4}-\d{2}$/
const PARCELAS_PATTERN = /^\d{1,2}$/

export const PARCELAS_MINIMAS = 1
export const PARCELAS_MAXIMAS = 48
export const ESTABELECIMENTO_MAXIMO = 200

export const esquemaCompra = z.object({
  contaId: z.string().min(1, 'Selecione a conta.'),
  categoriaId: z.string().min(1, 'Selecione a categoria.'),
  estabelecimento: z
    .string()
    .trim()
    .min(1, 'Informe o estabelecimento.')
    .max(ESTABELECIMENTO_MAXIMO, `Use no máximo ${ESTABELECIMENTO_MAXIMO} caracteres.`),
  dataCompra: z.string().regex(DATA_PATTERN, 'Informe a data da compra.'),
  totalParcelas: z
    .string()
    .trim()
    .min(1, 'Informe o número de parcelas.')
    .regex(PARCELAS_PATTERN, 'Informe um número inteiro de parcelas.')
    .transform((texto) => Number(texto))
    .refine(
      (parcelas) => parcelas >= PARCELAS_MINIMAS && parcelas <= PARCELAS_MAXIMAS,
      `Escolha entre ${PARCELAS_MINIMAS} e ${PARCELAS_MAXIMAS} parcelas.`,
    ),
  valorTotal: z
    .string()
    .trim()
    .min(1, 'Informe o valor total.')
    .regex(VALOR_PATTERN, 'Use no máximo duas casas decimais.')
    .transform((texto) => Number(texto.replace(',', '.')))
    .refine((valor) => Number.isFinite(valor) && valor > 0, 'O valor deve ser maior que zero.'),
  competenciaPrimeiraParcela: z
    .string()
    .refine(
      (valor) => valor === '' || COMPETENCIA_PATTERN.test(valor),
      'Informe a competência no formato AAAA-MM.',
    ),
})

export type CompraValidada = z.infer<typeof esquemaCompra>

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
