import { AlertCircleIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { MoneyText } from '@/components/MoneyText'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { TipoConta } from '@/features/configuracoes/api'
import {
  useBancos,
  useContasCadastro,
  useCriarConta,
  useEditarConta,
  useRemoverConta,
  useTitulares,
} from '@/features/configuracoes/queries'
import { isApiError, problemDetailText } from '@/lib/problem-details'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

const ROTULO_TIPO_CONTA: Record<TipoConta, string> = {
  ContaCorrente: 'Conta corrente',
  CartaoCredito: 'Cartão de crédito',
  Carteira: 'Carteira',
  Investimento: 'Investimento',
}

function hojeIso(): string {
  const agora = new Date()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-${dia}`
}

function converterDecimal(texto: string): number {
  const normalizado = texto.trim().replace(',', '.')
  if (normalizado === '') {
    return 0
  }
  const valor = Number(normalizado)
  return Number.isFinite(valor) ? valor : -1
}

export function ContasTab() {
  const contas = useContasCadastro()
  const bancos = useBancos()
  const titulares = useTitulares()
  const criar = useCriarConta()
  const editar = useEditarConta()
  const remover = useRemoverConta()

  const [nome, setNome] = useState('')
  const [bancoId, setBancoId] = useState('')
  const [titularId, setTitularId] = useState('')
  const [tipo, setTipo] = useState<TipoConta>('CartaoCredito')
  const [geraFaturaMensal, setGeraFaturaMensal] = useState(true)
  const [diaFechamento, setDiaFechamento] = useState('')
  const [diaVencimento, setDiaVencimento] = useState('')
  const [limiteCredito, setLimiteCredito] = useState('0')
  const [vigenciaInicio, setVigenciaInicio] = useState(hojeIso)
  const [erroLocal, setErroLocal] = useState<string | null>(null)

  const listaBancos = bancos.data ?? []
  const listaTitulares = titulares.data ?? []
  const bancoEfetivo = bancoId !== '' ? bancoId : listaBancos[0] ? String(listaBancos[0].id) : ''
  const titularEfetivo = titularId !== '' ? titularId : (listaTitulares[0]?.id ?? '')

  function submeter(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    if (nome.trim() === '') {
      setErroLocal('Informe o nome da conta.')
      return
    }

    if (bancoEfetivo === '') {
      setErroLocal('Selecione o banco.')
      return
    }

    const limite = converterDecimal(limiteCredito)
    if (limite < 0) {
      setErroLocal('Limite de crédito inválido.')
      return
    }

    setErroLocal(null)
    criar.mutate(
      {
        bancoId: Number(bancoEfetivo),
        titularId: titularEfetivo === '' ? null : titularEfetivo,
        nome: nome.trim(),
        tipo,
        geraFaturaMensal,
        diaFechamento: diaFechamento.trim() === '' ? null : Number(diaFechamento),
        diaVencimento: diaVencimento.trim() === '' ? null : Number(diaVencimento),
        limiteCredito: limite,
        vigenciaInicio: vigenciaInicio === '' ? null : vigenciaInicio,
      },
      {
        onSuccess: () => {
          setNome('')
          setDiaFechamento('')
          setDiaVencimento('')
          setLimiteCredito('0')
        },
      },
    )
  }

  if (contas.isPending) {
    return <Skeleton className="h-48 w-full" />
  }

  if (contas.isError) {
    return <ErrorState erro={contas.error} aoTentarNovamente={() => void contas.refetch()} />
  }

  const erroMutacao = criar.error ?? editar.error ?? remover.error

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Nova conta</CardTitle>
          <CardDescription>
            Contas marcadas com fatura mensal passam a aparecer na cobertura da competência.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={submeter} noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="conta-nome">Nome</Label>
              <Input
                id="conta-nome"
                value={nome}
                placeholder="Ex.: Itaú Black"
                onChange={(evento) => setNome(evento.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="conta-banco">Banco</Label>
              <select
                id="conta-banco"
                className={CLASSE_SELECT}
                value={bancoEfetivo}
                onChange={(evento) => setBancoId(evento.target.value)}
              >
                {listaBancos.map((banco) => (
                  <option key={String(banco.id)} value={String(banco.id)}>
                    {banco.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="conta-tipo">Tipo</Label>
              <select
                id="conta-tipo"
                className={CLASSE_SELECT}
                value={tipo}
                onChange={(evento) => setTipo(evento.target.value as TipoConta)}
              >
                <option value="CartaoCredito">Cartão de crédito</option>
                <option value="ContaCorrente">Conta corrente</option>
                <option value="Carteira">Carteira</option>
                <option value="Investimento">Investimento</option>
              </select>
            </div>

            {listaTitulares.length > 1 ? (
              <div className="space-y-1.5">
                <Label htmlFor="conta-titular">Titular</Label>
                <select
                  id="conta-titular"
                  className={CLASSE_SELECT}
                  value={titularEfetivo}
                  onChange={(evento) => setTitularId(evento.target.value)}
                >
                  {listaTitulares.map((titular) => (
                    <option key={titular.id} value={titular.id}>
                      {titular.nome}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="conta-vigencia">Vigência início</Label>
              <Input
                id="conta-vigencia"
                type="date"
                value={vigenciaInicio}
                onChange={(evento) => setVigenciaInicio(evento.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="conta-fechamento">Dia fechamento</Label>
              <Input
                id="conta-fechamento"
                type="number"
                min={1}
                max={31}
                value={diaFechamento}
                onChange={(evento) => setDiaFechamento(evento.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="conta-vencimento">Dia vencimento</Label>
              <Input
                id="conta-vencimento"
                type="number"
                min={1}
                max={31}
                value={diaVencimento}
                onChange={(evento) => setDiaVencimento(evento.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="conta-limite">Limite de crédito (R$)</Label>
              <Input
                id="conta-limite"
                inputMode="decimal"
                value={limiteCredito}
                onChange={(evento) => setLimiteCredito(evento.target.value)}
              />
            </div>

            <div className="flex items-end pb-1.5">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={geraFaturaMensal}
                  onChange={(evento) => setGeraFaturaMensal(evento.target.checked)}
                />
                Gera fatura mensal
              </label>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <Button type="submit" disabled={criar.isPending}>
                <PlusIcon aria-hidden="true" />
                {criar.isPending ? 'Salvando…' : 'Adicionar conta'}
              </Button>
            </div>
          </form>

          {erroLocal !== null ? (
            <Alert variant="destructive" className="mt-3">
              <AlertCircleIcon aria-hidden="true" />
              <AlertTitle>Dados inválidos</AlertTitle>
              <AlertDescription>{erroLocal}</AlertDescription>
            </Alert>
          ) : null}

          {erroMutacao !== null ? (
            <Alert variant="destructive" className="mt-3" data-testid="contas-erro">
              <AlertCircleIcon aria-hidden="true" />
              <AlertTitle>Falha ao salvar conta</AlertTitle>
              <AlertDescription>
                {isApiError(erroMutacao) ? problemDetailText(erroMutacao) : 'Tente novamente.'}
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Contas ativas</CardTitle>
          <CardDescription>{contas.data.length} conta(s) ativa(s).</CardDescription>
        </CardHeader>
        <CardContent>
          {contas.data.length === 0 ? (
            <EmptyState
              titulo="Nenhuma conta cadastrada"
              descricao="Cadastre sua primeira conta ou cartão acima para começar."
            />
          ) : (
            <div className="overflow-x-auto" data-testid="configuracoes-contas">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Banco</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Fatura mensal</TableHead>
                    <TableHead className="text-right">Limite</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contas.data.map((conta) => (
                    <TableRow key={conta.id}>
                      <TableCell className="font-medium">{conta.nome}</TableCell>
                      <TableCell>{conta.bancoNome}</TableCell>
                      <TableCell>{ROTULO_TIPO_CONTA[conta.tipo]}</TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={editar.isPending}
                          onClick={() =>
                            editar.mutate({
                              id: conta.id,
                              requisicao: {
                                geraFaturaMensal: !conta.geraFaturaMensal,
                                limparDiasFatura: false,
                                limparVigenciaFim: false,
                              },
                            })
                          }
                        >
                          {conta.geraFaturaMensal ? 'Sim' : 'Não'}
                        </Button>
                      </TableCell>
                      <TableCell className="text-right">
                        <MoneyText value={Number(conta.limiteCredito)} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          aria-label={`Desativar ${conta.nome}`}
                          disabled={remover.isPending}
                          onClick={() => remover.mutate(conta.id)}
                        >
                          <Trash2Icon aria-hidden="true" />
                          Desativar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
