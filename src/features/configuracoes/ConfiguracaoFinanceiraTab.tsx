import { AlertCircleIcon, CheckCircle2Icon, RotateCcwIcon, SaveIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { ErrorState } from '@/components/ErrorState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import type { ConfiguracaoFinanceiraResposta } from '@/features/configuracoes/api'
import {
  useConfiguracaoFinanceira,
  useRemoverOverrideConfiguracaoFinanceira,
  useSalvarConfiguracaoFinanceira,
  useTitulares,
} from '@/features/configuracoes/queries'
import { isApiError, problemDetailText } from '@/lib/problem-details'

const CLASSE_SELECT =
  'h-9 w-full max-w-sm rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'

interface ConfiguracaoFormProps {
  readonly escopoTitularId: string | null
  readonly inicial: ConfiguracaoFinanceiraResposta
  readonly salvando: boolean
  readonly removendo: boolean
  readonly erro: unknown
  readonly mensagemSucesso: string | null
  readonly aoSalvar: (valores: {
    reservaMinima: number
    percentualPoupanca: number
    horizonteProjecaoMeses: number
    confiancaMinima: number
    limiteRevisaoValor: number
    toleranciaConciliacaoValor: number
    toleranciaDivergenciaFatura: number
  }) => void
  readonly aoRemoverOverride: () => void
}

function ConfiguracaoFinanceiraForm({
  escopoTitularId,
  inicial,
  salvando,
  removendo,
  erro,
  mensagemSucesso,
  aoSalvar,
  aoRemoverOverride,
}: ConfiguracaoFormProps) {
  const [reservaMinima, setReservaMinima] = useState(() => String(inicial.reservaMinima))
  const [percentualPoupanca, setPercentualPoupanca] = useState(() =>
    String(inicial.percentualPoupanca),
  )
  const [horizonteProjecaoMeses, setHorizonteProjecaoMeses] = useState(() =>
    String(inicial.horizonteProjecaoMeses),
  )
  const [confiancaMinima, setConfiancaMinima] = useState(() => String(inicial.confiancaMinima))
  const [limiteRevisaoValor, setLimiteRevisaoValor] = useState(() =>
    String(inicial.limiteRevisaoValor),
  )
  const [toleranciaConciliacaoValor, setToleranciaConciliacaoValor] = useState(() =>
    String(inicial.toleranciaConciliacaoValor),
  )
  const [toleranciaDivergenciaFatura, setToleranciaDivergenciaFatura] = useState(() =>
    String(inicial.toleranciaDivergenciaFatura),
  )

  function submeter(evento: FormEvent) {
    evento.preventDefault()
    aoSalvar({
      reservaMinima: Number(reservaMinima.replace(',', '.')),
      percentualPoupanca: Number(percentualPoupanca.replace(',', '.')),
      horizonteProjecaoMeses: Number(horizonteProjecaoMeses),
      confiancaMinima: Number(confiancaMinima.replace(',', '.')),
      limiteRevisaoValor: Number(limiteRevisaoValor.replace(',', '.')),
      toleranciaConciliacaoValor: Number(toleranciaConciliacaoValor.replace(',', '.')),
      toleranciaDivergenciaFatura: Number(toleranciaDivergenciaFatura.replace(',', '.')),
    })
  }

  return (
    <form className="space-y-4" onSubmit={submeter}>
      {escopoTitularId !== null && !inicial.possuiOverride ? (
        <Alert>
          <AlertTitle>Usando fallback global</AlertTitle>
          <AlertDescription>
            Este titular ainda não tem override próprio. Os campos abaixo mostram os valores globais
            atuais; ao salvar, será criada uma configuração exclusiva para ele.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="cfg-reserva">Reserva mínima (R$)</Label>
          <Input
            id="cfg-reserva"
            inputMode="decimal"
            value={reservaMinima}
            onChange={(e) => setReservaMinima(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="cfg-poupanca">Percentual de poupança (0 a 1)</Label>
          <Input
            id="cfg-poupanca"
            inputMode="decimal"
            value={percentualPoupanca}
            onChange={(e) => setPercentualPoupanca(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Ex.: 0.10 equivale a 10%.</p>
        </div>

        <div className="space-y-1">
          <Label htmlFor="cfg-horizonte">Horizonte padrão (meses)</Label>
          <Input
            id="cfg-horizonte"
            type="number"
            min={1}
            max={24}
            value={horizonteProjecaoMeses}
            onChange={(e) => setHorizonteProjecaoMeses(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="cfg-confianca">Confiança mínima IA (0 a 1)</Label>
          <Input
            id="cfg-confianca"
            inputMode="decimal"
            value={confiancaMinima}
            onChange={(e) => setConfiancaMinima(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="cfg-limite-revisao">Valor p/ revisão obrigatória (R$)</Label>
          <Input
            id="cfg-limite-revisao"
            inputMode="decimal"
            value={limiteRevisaoValor}
            onChange={(e) => setLimiteRevisaoValor(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="cfg-tol-conciliacao">Tolerância conciliação (R$)</Label>
          <Input
            id="cfg-tol-conciliacao"
            inputMode="decimal"
            value={toleranciaConciliacaoValor}
            onChange={(e) => setToleranciaConciliacaoValor(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="cfg-tol-fatura">Tolerância divergência fatura (R$)</Label>
          <Input
            id="cfg-tol-fatura"
            inputMode="decimal"
            value={toleranciaDivergenciaFatura}
            onChange={(e) => setToleranciaDivergenciaFatura(e.target.value)}
          />
        </div>
      </div>

      {erro !== null && erro !== undefined ? (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertTitle>Falha ao salvar parâmetros</AlertTitle>
          <AlertDescription>
            {isApiError(erro) ? problemDetailText(erro) : 'Tente novamente.'}
          </AlertDescription>
        </Alert>
      ) : null}

      {mensagemSucesso !== null ? (
        <Alert>
          <CheckCircle2Icon aria-hidden="true" />
          <AlertTitle>Parâmetros atualizados</AlertTitle>
          <AlertDescription>{mensagemSucesso}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={salvando}>
          <SaveIcon aria-hidden="true" />
          {salvando ? 'Salvando…' : 'Salvar parâmetros'}
        </Button>
        {escopoTitularId !== null && inicial.possuiOverride ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={removendo}
            onClick={aoRemoverOverride}
          >
            <RotateCcwIcon aria-hidden="true" />
            Remover override (voltar ao global)
          </Button>
        ) : null}
      </div>
    </form>
  )
}

/**
 * Edição de `ConfiguracaoFinanceira` global e override por titular (`AD-11` / Fase 9.3).
 *
 * Quando um titular não possui override próprio, a API devolve a linha global por
 * fallback determinístico; salvar com um titular selecionado cria o override.
 */
export function ConfiguracaoFinanceiraTab() {
  const titulares = useTitulares(false)
  const [escopoTitularId, setEscopoTitularId] = useState<string | null>(null)
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null)

  const configuracao = useConfiguracaoFinanceira(escopoTitularId)
  const salvar = useSalvarConfiguracaoFinanceira()
  const removerOverride = useRemoverOverrideConfiguracaoFinanceira()

  const erroMutacao = salvar.error ?? removerOverride.error
  const listaTitulares = titulares.data ?? []

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Parâmetros financeiros</CardTitle>
            <CardDescription>
              Defina reserva mínima, meta de poupança e horizonte de projeção na configuração global
              ou como override exclusivo de um titular.
            </CardDescription>
          </div>
          {configuracao.data ? (
            <Badge variant={configuracao.data.possuiOverride ? 'default' : 'secondary'}>
              {configuracao.data.possuiOverride
                ? 'Override próprio do titular'
                : 'Origem: Global'}
            </Badge>
          ) : null}
        </div>

        <div className="space-y-1">
          <Label htmlFor="cfg-escopo-titular">Escopo da configuração</Label>
          <select
            id="cfg-escopo-titular"
            className={CLASSE_SELECT}
            value={escopoTitularId ?? ''}
            onChange={(e) => {
              setMensagemSucesso(null)
              setEscopoTitularId(e.target.value === '' ? null : e.target.value)
            }}
          >
            <option value="">Global (padrão do usuário)</option>
            {listaTitulares.map((titular) => (
              <option key={titular.id} value={titular.id}>
                {titular.ehProprio ? `${titular.nome} (Principal)` : titular.nome}
              </option>
            ))}
          </select>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {configuracao.isError ? (
          <ErrorState
            erro={configuracao.error}
            aoTentarNovamente={() => void configuracao.refetch()}
          />
        ) : configuracao.isPending ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <ConfiguracaoFinanceiraForm
            key={`${escopoTitularId ?? 'global'}:${configuracao.data.id}:${configuracao.data.atualizadoEm}`}
            escopoTitularId={escopoTitularId}
            inicial={configuracao.data}
            salvando={salvar.isPending}
            removendo={removerOverride.isPending}
            erro={erroMutacao}
            mensagemSucesso={mensagemSucesso}
            aoSalvar={(requisicao) => {
              setMensagemSucesso(null)
              salvar.mutate(
                { titularId: escopoTitularId, requisicao },
                {
                  onSuccess: () => {
                    setMensagemSucesso(
                      escopoTitularId === null
                        ? 'Configuração global atualizada.'
                        : 'Override do titular salvo.',
                    )
                  },
                },
              )
            }}
            aoRemoverOverride={() => {
              if (escopoTitularId === null) return
              setMensagemSucesso(null)
              removerOverride.mutate(escopoTitularId, {
                onSuccess: () => {
                  setMensagemSucesso(
                    'Override removido — este titular voltou a usar a configuração global.',
                  )
                },
              })
            }}
          />
        )}
      </CardContent>
    </Card>
  )
}
