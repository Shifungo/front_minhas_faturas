import { AlertCircleIcon, CornerDownRightIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { MoneyText } from '@/components/MoneyText'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import type { ContaResposta, TipoConta } from '@/features/configuracoes/api'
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

interface ContaAgrupada {
  readonly conta: ContaResposta
  readonly filhaDeContaCorrente: boolean
}

interface ContextoColunasContas {
  readonly listaTitulares: readonly {
    readonly id: string
    readonly nome: string
    readonly ehProprio: boolean
  }[]
  readonly editando: boolean
  readonly removendo: boolean
  readonly aoAlterarTitular: (contaId: string, titularId: string) => void
  readonly aoAlternarFatura: (conta: ContaResposta) => void
  readonly aoRemover: (contaId: string) => void
}

function criarColunasContas(ctx: ContextoColunasContas): readonly ColunaDataTable<ContaAgrupada>[] {
  return [
    {
      id: 'nome',
      cabecalho: 'Nome',
      ordenarPor: ({ conta }) => conta.nome,
      classeCelula: ({ filhaDeContaCorrente }) => (filhaDeContaCorrente ? 'pl-6' : undefined),
      celula: ({ conta, filhaDeContaCorrente }) => (
        <div className="space-y-0.5">
          <p className="flex items-center gap-1.5 font-medium">
            {filhaDeContaCorrente ? (
              <CornerDownRightIcon aria-hidden="true" className="size-3.5 text-muted-foreground" />
            ) : null}
            {conta.nome}
          </p>
          {conta.contaPaiNome ? (
            <p className="text-xs text-muted-foreground">Vinculado a {conta.contaPaiNome}</p>
          ) : null}
        </div>
      ),
    },
    {
      id: 'banco',
      cabecalho: 'Banco',
      ordenarPor: ({ conta }) => conta.bancoNome,
      celula: ({ conta }) => conta.bancoNome,
    },
    {
      id: 'titular',
      cabecalho: 'Titular',
      ordenarPor: ({ conta }) => conta.titularNome,
      celula: ({ conta }) => {
        const titularEstaNaLista = ctx.listaTitulares.some((t) => t.id === conta.titularId)
        return ctx.listaTitulares.length > 0 ? (
          <select
            aria-label={`Titular de ${conta.nome}`}
            className={CLASSE_SELECT}
            value={conta.titularId}
            disabled={ctx.editando}
            onChange={(evento) => ctx.aoAlterarTitular(conta.id, evento.target.value)}
          >
            {!titularEstaNaLista ? (
              <option value={conta.titularId}>{conta.titularNome}</option>
            ) : null}
            {ctx.listaTitulares.map((titular) => (
              <option key={titular.id} value={titular.id}>
                {titular.ehProprio ? `${titular.nome} (Principal)` : titular.nome}
              </option>
            ))}
          </select>
        ) : (
          conta.titularNome
        )
      },
    },
    {
      id: 'tipo',
      cabecalho: 'Tipo',
      ordenarPor: ({ conta }) => ROTULO_TIPO_CONTA[conta.tipo],
      celula: ({ conta }) => ROTULO_TIPO_CONTA[conta.tipo],
    },
    {
      id: 'documentoMensal',
      cabecalho: 'Documento mensal',
      ordenarPor: ({ conta }) => conta.geraFaturaMensal,
      celula: ({ conta }) => (
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={ctx.editando}
          onClick={() => ctx.aoAlternarFatura(conta)}
        >
          {conta.geraFaturaMensal ? 'Sim' : 'Não'}
        </Button>
      ),
    },
    {
      id: 'limite',
      cabecalho: 'Limite',
      alinhamento: 'right',
      ordenarPor: ({ conta }) =>
        conta.tipo === 'CartaoCredito' ? Number(conta.limiteCredito) : null,
      celula: ({ conta }) =>
        conta.tipo === 'CartaoCredito' ? (
          <MoneyText value={Number(conta.limiteCredito)} />
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      id: 'acoes',
      cabecalho: 'Ações',
      alinhamento: 'right',
      celula: ({ conta }) => (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          aria-label={`Desativar ${conta.nome}`}
          disabled={ctx.removendo}
          onClick={() => ctx.aoRemover(conta.id)}
        >
          <Trash2Icon aria-hidden="true" />
          Desativar
        </Button>
      ),
    },
  ]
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

interface ContaOrdenada {
  readonly conta: ContaResposta
  readonly filhaDeContaCorrente: boolean
}

/**
 * Ordena contas agrupando cada `ContaCorrente` seguida imediatamente pelos
 * `CartaoCredito` vinculados a ela, e depois as demais contas/cartões avulsos.
 */
function agruparContas(contas: readonly ContaResposta[]): ContaOrdenada[] {
  const contasCorrentes = contas.filter((c) => c.tipo === 'ContaCorrente')
  const idsCorrentes = new Set(contasCorrentes.map((c) => c.id))
  const resultado: ContaOrdenada[] = []
  const adicionadas = new Set<string>()

  for (const cc of contasCorrentes) {
    resultado.push({ conta: cc, filhaDeContaCorrente: false })
    adicionadas.add(cc.id)

    for (const cartao of contas) {
      if (cartao.contaPaiId === cc.id && !adicionadas.has(cartao.id)) {
        resultado.push({ conta: cartao, filhaDeContaCorrente: true })
        adicionadas.add(cartao.id)
      }
    }
  }

  for (const restante of contas) {
    if (!adicionadas.has(restante.id)) {
      resultado.push({
        conta: restante,
        filhaDeContaCorrente:
          restante.contaPaiId !== null &&
          restante.contaPaiId !== undefined &&
          idsCorrentes.has(restante.contaPaiId),
      })
    }
  }

  return resultado
}

export function ContasTab() {
  const contas = useContasCadastro()
  const bancos = useBancos()
  const titulares = useTitulares()
  const criar = useCriarConta()
  const editar = useEditarConta()
  const remover = useRemoverConta()

  const [tipo, setTipo] = useState<TipoConta>('CartaoCredito')
  const [nome, setNome] = useState('')
  const [bancoId, setBancoId] = useState('')
  const [titularId, setTitularId] = useState('')
  const [contaPaiId, setContaPaiId] = useState('')
  const [geraFaturaMensal, setGeraFaturaMensal] = useState(true)
  const [diaFechamento, setDiaFechamento] = useState('')
  const [diaVencimento, setDiaVencimento] = useState('')
  const [limiteCredito, setLimiteCredito] = useState('0')
  const [vigenciaInicio, setVigenciaInicio] = useState(hojeIso)
  const [erroLocal, setErroLocal] = useState<string | null>(null)

  const listaBancos = bancos.data ?? []
  const listaTitulares = titulares.data ?? []
  const listaContas = contas.data ?? []
  const contasCorrentes = listaContas.filter((c) => c.tipo === 'ContaCorrente')

  const bancoEfetivo = bancoId !== '' ? bancoId : listaBancos[0] ? String(listaBancos[0].id) : ''
  const titularPadrao = listaTitulares.find((titular) => titular.ehProprio) ?? listaTitulares[0]
  const titularEfetivo = titularId !== '' ? titularId : (titularPadrao?.id ?? '')
  const ehCartao = tipo === 'CartaoCredito'

  function aoTrocarTipo(novoTipo: TipoConta) {
    setTipo(novoTipo)
    if (novoTipo !== 'CartaoCredito') {
      setContaPaiId('')
      setDiaFechamento('')
      setDiaVencimento('')
      setLimiteCredito('0')
      setGeraFaturaMensal(novoTipo === 'ContaCorrente')
    } else {
      setGeraFaturaMensal(true)
    }
  }

  function aoTrocarContaPai(novaContaPaiId: string) {
    setContaPaiId(novaContaPaiId)
    if (novaContaPaiId === '') {
      return
    }

    const contaPai = contasCorrentes.find((c) => c.id === novaContaPaiId)
    if (contaPai) {
      setBancoId(String(contaPai.bancoId))
      setTitularId(contaPai.titularId)
    }
  }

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

    const limite = ehCartao ? converterDecimal(limiteCredito) : 0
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
        diaFechamento: ehCartao && diaFechamento.trim() !== '' ? Number(diaFechamento) : null,
        diaVencimento: ehCartao && diaVencimento.trim() !== '' ? Number(diaVencimento) : null,
        limiteCredito: limite,
        vigenciaInicio: vigenciaInicio === '' ? null : vigenciaInicio,
        contaPaiId: ehCartao && contaPaiId !== '' ? contaPaiId : null,
      },
      {
        onSuccess: () => {
          setNome('')
          setContaPaiId('')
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
  const contasAgrupadas = agruparContas(listaContas)

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Nova conta</CardTitle>
          <CardDescription>
            Escolha o tipo primeiro: contas correntes são únicas por banco e titular; cartões podem
            ser vinculados a uma conta corrente (preenchendo banco e titular automaticamente) ou
            cadastrados de forma independente.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={submeter} noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="conta-tipo">Tipo</Label>
              <select
                id="conta-tipo"
                className={CLASSE_SELECT}
                value={tipo}
                onChange={(evento) => aoTrocarTipo(evento.target.value as TipoConta)}
              >
                <option value="CartaoCredito">Cartão de crédito</option>
                <option value="ContaCorrente">Conta corrente</option>
                <option value="Investimento">Investimento</option>
                <option value="Carteira">Carteira</option>
              </select>
            </div>

            {ehCartao ? (
              <div className="space-y-1.5">
                <Label htmlFor="conta-pai">Conta corrente vinculada (opcional)</Label>
                <select
                  id="conta-pai"
                  className={CLASSE_SELECT}
                  value={contaPaiId}
                  onChange={(evento) => aoTrocarContaPai(evento.target.value)}
                >
                  <option value="">Nenhuma (cartão independente)</option>
                  {contasCorrentes.map((cc) => (
                    <option key={cc.id} value={cc.id}>
                      {cc.nome} · {cc.bancoNome} ({cc.titularNome})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="conta-nome">Nome</Label>
              <Input
                id="conta-nome"
                value={nome}
                placeholder={ehCartao ? 'Ex.: Itaú Black' : 'Ex.: Inter CC'}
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
              <Label htmlFor="conta-titular">Titular</Label>
              <select
                id="conta-titular"
                className={CLASSE_SELECT}
                value={titularEfetivo}
                disabled={listaTitulares.length === 0}
                onChange={(evento) => setTitularId(evento.target.value)}
              >
                {listaTitulares.map((titular) => (
                  <option key={titular.id} value={titular.id}>
                    {titular.ehProprio ? `${titular.nome} (Principal)` : titular.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="conta-vigencia">Vigência início</Label>
              <Input
                id="conta-vigencia"
                type="date"
                value={vigenciaInicio}
                onChange={(evento) => setVigenciaInicio(evento.target.value)}
              />
            </div>

            {ehCartao ? (
              <>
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
              </>
            ) : null}

            <div className="flex items-end pb-1.5">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={geraFaturaMensal}
                  onChange={(evento) => setGeraFaturaMensal(evento.target.checked)}
                />
                {ehCartao ? 'Gera fatura mensal' : 'Gera extrato/documento mensal'}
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
          <CardDescription>{listaContas.length} conta(s) ativa(s).</CardDescription>
        </CardHeader>
        <CardContent>
          {listaContas.length === 0 ? (
            <EmptyState
              titulo="Nenhuma conta cadastrada"
              descricao="Cadastre sua primeira conta ou cartão acima para começar."
            />
          ) : (
            <DataTable
              dados={contasAgrupadas}
              chaveLinha={({ conta }) => conta.id}
              testId="configuracoes-contas"
              colunas={criarColunasContas({
                listaTitulares,
                editando: editar.isPending,
                removendo: remover.isPending,
                aoAlterarTitular: (id, novoTitularId) =>
                  editar.mutate({
                    id,
                    requisicao: {
                      titularId: novoTitularId,
                      limparDiasFatura: false,
                      limparVigenciaFim: false,
                      limparContaPai: false,
                    },
                  }),
                aoAlternarFatura: (conta) =>
                  editar.mutate({
                    id: conta.id,
                    requisicao: {
                      geraFaturaMensal: !conta.geraFaturaMensal,
                      limparDiasFatura: false,
                      limparVigenciaFim: false,
                      limparContaPai: false,
                    },
                  }),
                aoRemover: (id) => remover.mutate(id),
              })}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
