import { useState, type ChangeEvent, type FormEvent } from 'react'
import { AlertTriangleIcon, MessageCircleIcon } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { isApiError, problemDetailText } from '@/lib/problem-details'
import type { RespostaChatConsultor } from '@/features/consultor/api'
import { esquemaConsulta, mensagensDeErro } from '@/features/consultor/validacao'

/** Uma pergunta já respondida, mantida no histórico local da tela. */
export interface InteracaoConsultor {
  readonly pergunta: string
  readonly resposta: RespostaChatConsultor
}

interface ChatConsultorProps {
  readonly historico: readonly InteracaoConsultor[]
  readonly enviando: boolean
  readonly erro: unknown
  readonly aoPerguntar: (pergunta: string) => void
}

/**
 * Chat com o consultor (`docs/04-api.md` §4.8).
 *
 * A resposta é gerada pela IA sobre dados determinísticos. O painel mostra
 * quais ferramentas foram acionadas e as fontes citadas, para que a resposta
 * seja auditável (§9, regra 8).
 */
export function ChatConsultor({ historico, enviando, erro, aoPerguntar }: ChatConsultorProps) {
  const [pergunta, setPergunta] = useState('')
  const [erroValidacao, setErroValidacao] = useState<string | null>(null)

  function alterar(evento: ChangeEvent<HTMLTextAreaElement>) {
    setPergunta(evento.target.value)
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    const resultado = esquemaConsulta.safeParse({ pergunta })
    if (!resultado.success) {
      setErroValidacao(mensagensDeErro(resultado.error).pergunta ?? 'Pergunta inválida.')
      return
    }

    setErroValidacao(null)
    aoPerguntar(resultado.data.pergunta)
    setPergunta('')
  }

  const mensagemErro =
    erro === undefined || erro === null
      ? null
      : isApiError(erro)
        ? problemDetailText(erro)
        : 'Não foi possível falar com a API.'

  return (
    <Card data-testid="chat-consultor">
      <CardHeader>
        <CardTitle>Pergunte ao consultor</CardTitle>
        <CardDescription>
          Perguntas sobre gastos, limites e compras. As ferramentas acionadas e as fontes ficam
          visíveis em cada resposta.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form className="space-y-2" onSubmit={enviar} noValidate>
          <label className="text-sm font-medium" htmlFor="consultor-pergunta">
            Sua pergunta
          </label>
          <Textarea
            id="consultor-pergunta"
            rows={3}
            placeholder="Posso comprar uma bicicleta de R$ 3.000 em 10 vezes?"
            value={pergunta}
            onChange={alterar}
          />
          {erroValidacao ? <p className="text-xs text-destructive">{erroValidacao}</p> : null}
          <div className="flex justify-end">
            <Button type="submit" disabled={enviando}>
              <MessageCircleIcon aria-hidden="true" />
              {enviando ? 'Consultando…' : 'Perguntar'}
            </Button>
          </div>
        </form>

        {mensagemErro ? (
          <Alert variant="destructive" data-testid="chat-erro">
            <AlertTriangleIcon aria-hidden="true" />
            <AlertTitle>O consultor não respondeu</AlertTitle>
            <AlertDescription>{mensagemErro}</AlertDescription>
          </Alert>
        ) : null}

        {historico.length > 0 ? (
          <ol className="space-y-3" data-testid="chat-historico">
            {historico.map((interacao, indice) => (
              <li key={`${indice}-${interacao.resposta.consultaId}`} className="space-y-2">
                <p className="text-sm font-medium">{interacao.pergunta}</p>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-sm whitespace-pre-line">{interacao.resposta.resposta}</p>
                  {interacao.resposta.ferramentasUsadas.length > 0 ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Ferramentas: {interacao.resposta.ferramentasUsadas.join(', ')}
                    </p>
                  ) : null}
                  {interacao.resposta.fontes.length > 0 ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Fontes: {interacao.resposta.fontes.join(', ')}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground" data-testid="chat-vazio">
            Nenhuma pergunta feita ainda.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
