import { AlertCircleIcon, CheckCircle2Icon, UploadIcon } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  useContasUpload,
  useEnviarArquivo,
  type EtapaUpload,
} from '@/features/ingestao/queries'
import {
  ACCEPT_ARQUIVOS,
  LIMITE_UPLOAD_BYTES,
  validarArquivo,
} from '@/features/ingestao/validacao'
import { formatarTamanho } from '@/lib/formatos'
import { isApiError, problemDetailText } from '@/lib/problem-details'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

const ROTULO_ETAPA: Record<EtapaUpload, string> = {
  enviando: 'Enviando o arquivo direto para o storage…',
  confirmando: 'Confirmando o envio e enfileirando o processamento…',
}

interface UploadCardProps {
  /** Competência `AAAA-MM` ativa, usada para invalidar a cobertura correta. */
  readonly competencia: string | null
}

/**
 * Upload de faturas e extratos em três passos (`docs/08-frontend.md` §5.4).
 *
 * A validação local é só de formato, tamanho e seleção de conta: nada além de
 * 10 MB, e apenas PDF/CSV/TXT/JPG/PNG. Nenhum byte passa pelo host do frontend
 * — o `PUT` vai direto para a URL assinada devolvida pela API.
 */
export function UploadCard({ competencia }: UploadCardProps) {
  const idInput = useId()
  const idConta = useId()
  const contasConsulta = useContasUpload()
  const envio = useEnviarArquivo(competencia)
  const [contaSelecionada, setContaSelecionada] = useState('')
  const [arquivoSelecionado, setArquivoSelecionado] = useState<File | null>(null)
  const [erroValidacao, setErroValidacao] = useState<string | null>(null)
  const [etapa, setEtapa] = useState<EtapaUpload | null>(null)
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null)
  const [chaveInput, setChaveInput] = useState(0)

  const contas = contasConsulta.data ?? []
  const cartoes = contas.filter((conta) => conta.tipo === 'CartaoCredito')
  const contasBancarias = contas.filter((conta) => conta.tipo !== 'CartaoCredito')
  const contaEfetiva =
    contaSelecionada !== '' ? contaSelecionada : contas.length === 1 ? contas[0].id : ''

  function selecionarArquivo(arquivo: File | null) {
    setArquivoSelecionado(arquivo)
    setMensagemSucesso(null)
    envio.reset()

    if (arquivo === null) {
      setErroValidacao(null)
      return
    }

    setErroValidacao(validarArquivo(arquivo))
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    if (contas.length > 1 && contaEfetiva === '') {
      setErroValidacao('Escolha a conta antes de enviar o arquivo.')
      return
    }

    if (arquivoSelecionado === null) {
      setErroValidacao('Escolha um arquivo antes de enviar.')
      return
    }

    const problema = validarArquivo(arquivoSelecionado)

    if (problema !== null) {
      setErroValidacao(problema)
      return
    }

    setErroValidacao(null)

    try {
      await envio.mutateAsync({
        arquivo: arquivoSelecionado,
        contaId: contaEfetiva === '' ? null : contaEfetiva,
        aoMudarEtapa: setEtapa,
      })
      setMensagemSucesso(
        `${arquivoSelecionado.name} enviado. O processamento foi enfileirado.`,
      )
      setArquivoSelecionado(null)
      setChaveInput((chave) => chave + 1)
    } catch {
      // O erro da mutação já é exibido no alerta abaixo.
    } finally {
      setEtapa(null)
    }
  }

  const erroEnvio = envio.isError
    ? isApiError(envio.error)
      ? problemDetailText(envio.error)
      : 'Não foi possível enviar o arquivo. Tente novamente.'
    : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Enviar documento</CardTitle>
        <CardDescription>
          PDF, CSV, TXT, JPG ou PNG até {formatarTamanho(LIMITE_UPLOAD_BYTES)}. O arquivo vai
          direto para o storage; a API só reserva a URL e confirma o envio.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <form className="space-y-3" onSubmit={enviar} noValidate>
          <div className="space-y-2">
            <Label htmlFor={idConta}>Conta</Label>
            <select
              id={idConta}
              className={CLASSE_SELECT}
              value={contaEfetiva}
              disabled={envio.isPending || contasConsulta.isPending || contas.length === 0}
              onChange={(evento) => {
                setContaSelecionada(evento.target.value)
                setErroValidacao(null)
              }}
            >
              <option value="">
                {contasConsulta.isPending
                  ? 'Carregando contas…'
                  : contas.length === 0
                    ? 'Nenhuma conta ativa cadastrada'
                    : 'Selecione a conta ou cartão…'}
              </option>
              {cartoes.length > 0 ? (
                <optgroup label="Cartões de crédito (Faturas)">
                  {cartoes.map((conta) => (
                    <option key={conta.id} value={conta.id}>
                      {conta.nome} ({conta.bancoNome} · {conta.titularNome})
                    </option>
                  ))}
                </optgroup>
              ) : null}
              {contasBancarias.length > 0 ? (
                <optgroup label="Contas bancárias (Extratos)">
                  {contasBancarias.map((conta) => (
                    <option key={conta.id} value={conta.id}>
                      {conta.nome} ({conta.bancoNome} · {conta.titularNome})
                    </option>
                  ))}
                </optgroup>
              ) : null}
            </select>
            <p className="text-xs text-muted-foreground">
              Faturas vão para cartões de crédito; extratos para contas bancárias. Se houver 1
              cartão vinculado à conta corrente, o sistema roteia automaticamente.
            </p>
            {contasConsulta.isError ? (
              <p className="text-xs text-destructive">
                {isApiError(contasConsulta.error)
                  ? problemDetailText(contasConsulta.error)
                  : 'Não foi possível carregar as contas.'}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor={idInput}>Arquivo</Label>
            <Input
              id={idInput}
              key={chaveInput}
              type="file"
              accept={ACCEPT_ARQUIVOS}
              aria-invalid={erroValidacao !== null}
              aria-describedby={`${idInput}-limite`}
              disabled={envio.isPending}
              onChange={(evento) => selecionarArquivo(evento.target.files?.[0] ?? null)}
            />
            <p id={`${idInput}-limite`} className="text-xs text-muted-foreground">
              Formatos aceitos: {ACCEPT_ARQUIVOS.replaceAll(',', ', ')}.
            </p>
          </div>

          {erroValidacao !== null ? (
            <Alert variant="destructive">
              <AlertCircleIcon aria-hidden="true" />
              <AlertTitle>Envio não aceito</AlertTitle>
              <AlertDescription>{erroValidacao}</AlertDescription>
            </Alert>
          ) : null}

          <Button type="submit" disabled={envio.isPending || arquivoSelecionado === null}>
            <UploadIcon aria-hidden="true" />
            {envio.isPending ? 'Enviando…' : 'Enviar arquivo'}
          </Button>
        </form>

        {etapa !== null ? (
          <output className="block text-sm text-muted-foreground" aria-live="polite">
            {ROTULO_ETAPA[etapa]}
          </output>
        ) : null}

        {mensagemSucesso !== null ? (
          <Alert>
            <CheckCircle2Icon aria-hidden="true" />
            <AlertTitle>Arquivo enviado</AlertTitle>
            <AlertDescription>{mensagemSucesso}</AlertDescription>
          </Alert>
        ) : null}

        {erroEnvio !== null ? (
          <Alert variant="destructive">
            <AlertCircleIcon aria-hidden="true" />
            <AlertTitle>Falha no upload</AlertTitle>
            <AlertDescription>
              <p>{erroEnvio}</p>
            </AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
    </Card>
  )
}
