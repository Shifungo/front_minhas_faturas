import { z } from 'zod'

/**
 * Validação da edição de transação.
 *
 * A tela só confere o formato mínimo; se o lançamento já foi conciliado, a API
 * devolve `409` e o `detail` é exibido sem tentativa de contorno
 * (`docs/08-frontend.md` §9, regra 8).
 */

export const esquemaEdicaoTransacao = z.object({
  estabelecimento: z.string().trim().min(1, 'Informe o estabelecimento.'),
})

export type EdicaoTransacaoValidada = z.infer<typeof esquemaEdicaoTransacao>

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
