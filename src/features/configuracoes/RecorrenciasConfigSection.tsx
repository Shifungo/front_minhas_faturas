import { useState, type FormEvent } from 'react'
import {
  AlertCircleIcon,
  CalendarClockIcon,
  LinkIcon,
  MessageSquareTextIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'
import { MoneyText } from '@/components/MoneyText'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import type {
  DirecaoRecorrencia,
  NaturezaRecorrencia,
  OcorrenciaRecorrenciaItem,
  RecorrenciaResposta,
  StatusOcorrenciaRecorrencia,
  TipoAlteracaoValor,
  TipoJustificativaRecorrencia,
  TipoRecorrencia,
  TitularResposta,
  TransacaoParaVinculo,
} from '@/features/configuracoes/api'
import {
  useCriarRecorrencia,
  useJustificarRecorrencia,
  useOcorrenciasRecorrencia,
  useRecorrencias,
  useRemoverJustificativaRecorrencia,
  useRemoverRecorrencia,
  useTransacoesParaRecorrencia,
  useVincularTransacaoRecorrencia,
} from '@/features/configuracoes/queries'
import { formatCompetencia } from '@/lib/competencia'
import { formatarData } from '@/lib/formatos'
import { isApiError, problemDetailText } from '@/lib/problem-details'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

const TIPOS_DESPESA: readonly { valor: TipoRecorrencia; rotulo: string }[] = [
  { valor: 'Conta', rotulo: 'Conta (água, luz, internet, aluguel)' },
  { valor: 'Assinatura', rotulo: 'Assinatura' },
  { valor: 'Financiamento', rotulo: 'Financiamento' },
  { valor: 'Outra', rotulo: 'Outra' },
]

const TIPOS_RECEITA: readonly { valor: TipoRecorrencia; rotulo: string }[] = [
  { valor: 'Salario', rotulo: 'Salário' },
  { valor: 'Outra', rotulo: 'Outra' },
]

const ROTULO_STATUS: Record<StatusOcorrenciaRecorrencia, string> = {
  Paga: 'Paga / Recebida',
  AguardandoDocumento: 'Aguardando doc',
  Ausente: 'Ausente',
  ValorAlterado: 'Valor alterado',
  Justificada: 'Justificada',
}

function varianteStatus(
  status: StatusOcorrenciaRecorrencia,
): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'Paga':
      return 'default'
    case 'Ausente':
    case 'ValorAlterado':
      return 'destructive'
    case 'Justificada':
      return 'secondary'
    default:
      return 'outline'
  }
}

interface RecorrenciasConfigSectionProps {
  readonly titulares: readonly TitularResposta[]
}

function criarColunasRecorrenciasConfig(
  aoAbrirHistorico: (item: RecorrenciaResposta) => void,
  aoRemover: (id: string) => void,
): readonly ColunaDataTable<RecorrenciaResposta>[] {
  return [
    {
      id: 'descricao',
      cabecalho: 'Descrição',
      ordenarPor: (item) => item.descricao,
      celula: (item) => (
        <>
          <div className="font-medium">{item.descricao}</div>
          <div className="text-xs text-muted-foreground">
            {item.contaNome} · {item.categoriaNome}
          </div>
        </>
      ),
    },
    {
      id: 'tipo',
      cabecalho: 'Tipo',
      classeCelula: 'text-xs',
      ordenarPor: (item) => `${item.direcao} ${item.tipo}`,
      celula: (item) => (
        <>
          <Badge variant="outline">{item.direcao}</Badge>{' '}
          <span className="text-muted-foreground">{item.tipo}</span>
        </>
      ),
    },
    {
      id: 'natureza',
      cabecalho: 'Natureza',
      ordenarPor: (item) => (item.natureza === 'Fixa' ? 'Fixa' : 'Variável'),
      celula: (item) => (
        <Badge variant={item.natureza === 'Fixa' ? 'secondary' : 'outline'}>
          {item.natureza === 'Fixa' ? 'Fixa' : 'Variável'}
        </Badge>
      ),
    },
    {
      id: 'titular',
      cabecalho: 'Titular',
      classeCelula: 'text-xs text-muted-foreground',
      ordenarPor: (item) => item.titularNome ?? 'Compartilhado',
      celula: (item) => item.titularNome ?? 'Compartilhado',
    },
    {
      id: 'dia',
      cabecalho: 'Dia',
      ordenarPor: (item) => Number(item.dia),
      celula: (item) => String(item.dia),
    },
    {
      id: 'projecao',
      cabecalho: 'Projeção',
      alinhamento: 'right',
      ordenarPor: (item) => Number(item.valorProjetado),
      celula: (item) => (
        <>
          <MoneyText value={Number(item.valorProjetado)} />
          {item.natureza === 'Variavel' && item.mediaUltimos12Meses !== null ? (
            <div className="text-[11px] text-muted-foreground">
              Média ({String(item.quantidadeOcorrencias)}m)
            </div>
          ) : null}
        </>
      ),
    },
    {
      id: 'acoes',
      cabecalho: 'Ações',
      alinhamento: 'right',
      celula: (item) => (
        <div className="flex justify-end gap-1">
          <Button type="button" variant="outline" size="xs" onClick={() => aoAbrirHistorico(item)}>
            <CalendarClockIcon aria-hidden="true" />
            Histórico
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-label={`Desativar ${item.descricao}`}
            onClick={() => aoRemover(item.id)}
          >
            <Trash2Icon aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ]
}

function criarColunasOcorrenciasHistorico(
  aoRemoverJustificativa: (competencia: string, tipo: TipoJustificativaRecorrencia) => void,
  aoSolicitarVinculo: (competencia: string) => void,
  aoAbrirJustificativa: (item: OcorrenciaRecorrenciaItem) => void,
): readonly ColunaDataTable<OcorrenciaRecorrenciaItem>[] {
  return [
    {
      id: 'mes',
      cabecalho: 'Mês',
      classeCelula: 'font-medium',
      ordenarPor: (item) => item.competencia,
      celula: (item) => formatCompetencia(item.competencia),
    },
    {
      id: 'status',
      cabecalho: 'Status',
      ordenarPor: (item) => ROTULO_STATUS[item.status],
      celula: (item) => (
        <Badge variant={varianteStatus(item.status)}>{ROTULO_STATUS[item.status]}</Badge>
      ),
    },
    {
      id: 'esperado',
      cabecalho: 'Esperado',
      alinhamento: 'right',
      ordenarPor: (item) => Number(item.valorEsperado),
      celula: (item) => <MoneyText value={Number(item.valorEsperado)} />,
    },
    {
      id: 'real',
      cabecalho: 'Real',
      alinhamento: 'right',
      ordenarPor: (item) => (item.valorReal === null ? null : Number(item.valorReal)),
      celula: (item) =>
        item.valorReal === null ? '—' : <MoneyText value={Number(item.valorReal)} />,
    },
    {
      id: 'anoAnterior',
      cabecalho: 'Ano anterior',
      alinhamento: 'right',
      classeCelula: 'text-xs',
      ordenarPor: (item) => (item.valorAnoAnterior === null ? null : Number(item.valorAnoAnterior)),
      celula: (item) =>
        item.valorAnoAnterior === null ? (
          '—'
        ) : (
          <span>
            <MoneyText value={Number(item.valorAnoAnterior)} />
            {item.variacaoAnoAnteriorPercentual !== null ? (
              <span className="ml-1 text-muted-foreground">
                ({Number(item.variacaoAnoAnteriorPercentual) > 0 ? '+' : ''}
                {String(item.variacaoAnoAnteriorPercentual)}%)
              </span>
            ) : null}
          </span>
        ),
    },
    {
      id: 'justificativa',
      cabecalho: 'Justificativa',
      classeCelula: 'max-w-44 whitespace-normal text-xs',
      ordenarPor: (item) => (item.justificativaValor ?? item.justificativaAusencia)?.descricao ?? null,
      celula: (item) => {
        const justificativaAtiva = item.justificativaValor ?? item.justificativaAusencia
        return justificativaAtiva !== null && justificativaAtiva !== undefined ? (
          <div className="flex items-center gap-1">
            <span>{justificativaAtiva.descricao}</span>
            <button
              type="button"
              className="text-destructive underline"
              onClick={() => aoRemoverJustificativa(item.competencia, justificativaAtiva.tipo)}
            >
              remover
            </button>
          </div>
        ) : (
          '—'
        )
      },
    },
    {
      id: 'acoes',
      cabecalho: 'Ações',
      alinhamento: 'right',
      celula: (item) => (
        <div className="flex justify-end gap-1">
          {item.transacaoId === null ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => aoSolicitarVinculo(item.competencia)}
            >
              <LinkIcon aria-hidden="true" />
              Vincular
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => aoAbrirJustificativa(item)}
          >
            <MessageSquareTextIcon aria-hidden="true" />
            Justificar
          </Button>
        </div>
      ),
    },
  ]
}

export function RecorrenciasConfigSection({ titulares }: RecorrenciasConfigSectionProps) {
  const [filtroDirecao, setFiltroDirecao] = useState<'Todas' | DirecaoRecorrencia>('Todas')
  const recorrencias = useRecorrencias(filtroDirecao === 'Todas' ? undefined : filtroDirecao)
  const criarRecorrencia = useCriarRecorrencia()
  const removerRecorrencia = useRemoverRecorrencia()

  // Dialog de criação via transação
  const [dialogoCriarAberto, setDialogoCriarAberto] = useState(false)
  const [buscaTransacao, setBuscaTransacao] = useState('')
  const [transacaoSelecionada, setTransacaoSelecionada] = useState<TransacaoParaVinculo | null>(
    null,
  )
  const [descricao, setDescricao] = useState('')
  const [direcao, setDirecao] = useState<DirecaoRecorrencia>('Despesa')
  const [natureza, setNatureza] = useState<NaturezaRecorrencia>('Fixa')
  const [tipo, setTipo] = useState<TipoRecorrencia>('Conta')
  const [titularId, setTitularId] = useState('')
  const [aprenderFuturas, setAprenderFuturas] = useState(true)
  const [escopoGlobal, setEscopoGlobal] = useState(false)

  // Dialog de histórico (12 meses)
  const [recorrenciaHistorico, setRecorrenciaHistorico] = useState<RecorrenciaResposta | null>(null)

  const candidatasCriacao = useTransacoesParaRecorrencia(
    { busca: buscaTransacao, apenasSemRecorrencia: true },
    dialogoCriarAberto,
  )

  function abrirCriar() {
    setBuscaTransacao('')
    setTransacaoSelecionada(null)
    setDescricao('')
    setDirecao('Despesa')
    setNatureza('Fixa')
    setTipo('Conta')
    setTitularId('')
    setAprenderFuturas(true)
    setEscopoGlobal(false)
    setDialogoCriarAberto(true)
  }

  function selecionarTransacaoOrigem(trx: TransacaoParaVinculo) {
    const dir: DirecaoRecorrencia = trx.tipoTransacao === 'Credito' ? 'Receita' : 'Despesa'
    setTransacaoSelecionada(trx)
    setDescricao(trx.nomeExibicao ?? trx.estabelecimento)
    setDirecao(dir)
    setTipo(dir === 'Receita' ? 'Salario' : 'Conta')
  }

  function submeterCriacao(e: FormEvent) {
    e.preventDefault()
    if (transacaoSelecionada === null || descricao.trim() === '') return
    criarRecorrencia.mutate(
      {
        transacaoOrigemId: transacaoSelecionada.id,
        direcao,
        natureza,
        tipo,
        descricao: descricao.trim(),
        titularId: titularId === '' ? null : titularId,
        aprenderRegraFuturas: aprenderFuturas,
        escopoGlobal,
      },
      {
        onSuccess: () => setDialogoCriarAberto(false),
      },
    )
  }

  const lista = recorrencias.data ?? []
  const erroMutacao = criarRecorrencia.error ?? removerRecorrencia.error
  const tiposDisponiveis = direcao === 'Receita' ? TIPOS_RECEITA : TIPOS_DESPESA

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3 sm:flex-row">
        <div>
          <CardTitle className="text-base">Contas e receitas recorrentes</CardTitle>
          <CardDescription>
            {lista.length} ativa(s). Toda recorrência nasce vinculada a uma transação real.
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border p-0.5 text-xs">
            {(['Todas', 'Despesa', 'Receita'] as const).map((opcao) => (
              <button
                key={opcao}
                type="button"
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  filtroDirecao === opcao
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                onClick={() => setFiltroDirecao(opcao)}
              >
                {opcao === 'Todas' ? 'Todas' : opcao === 'Despesa' ? 'Despesas' : 'Receitas'}
              </button>
            ))}
          </div>

          <Button type="button" size="sm" onClick={abrirCriar}>
            <PlusIcon aria-hidden="true" />
            Nova recorrência
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {erroMutacao !== null ? (
          <Alert variant="destructive">
            <AlertCircleIcon aria-hidden="true" />
            <AlertTitle>Falha em recorrências</AlertTitle>
            <AlertDescription>
              {isApiError(erroMutacao) ? problemDetailText(erroMutacao) : 'Tente novamente.'}
            </AlertDescription>
          </Alert>
        ) : null}

        {lista.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Nenhuma recorrência cadastrada. Clique em &ldquo;Nova recorrência&rdquo; para criar a
            partir de uma transação importada.
          </p>
        ) : (
          <DataTable
            dados={lista}
            chaveLinha={(item) => item.id}
            colunas={criarColunasRecorrenciasConfig(setRecorrenciaHistorico, (id) =>
              removerRecorrencia.mutate(id),
            )}
          />
        )}
      </CardContent>

      {/* Dialog: criar recorrência obrigatoriamente a partir de uma transação */}
      <Dialog open={dialogoCriarAberto} onOpenChange={setDialogoCriarAberto}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nova recorrência a partir de transação</DialogTitle>
            <DialogDescription>
              Selecione uma transação real para dar origem à recorrência. Não é possível criar do
              zero sem transação vinculada.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4" onSubmit={submeterCriacao}>
            <div className="space-y-2">
              <Label htmlFor="busca-trx-recorrencia">1. Buscar e escolher transação</Label>
              <Input
                id="busca-trx-recorrencia"
                placeholder="Buscar por estabelecimento (ex.: Vivo, Enel, Spotify, Salário)…"
                value={buscaTransacao}
                onChange={(e) => setBuscaTransacao(e.target.value)}
              />

              <div className="max-h-48 overflow-y-auto rounded-lg border">
                {candidatasCriacao.isPending ? (
                  <Skeleton className="m-2 h-24" />
                ) : (candidatasCriacao.data ?? []).length === 0 ? (
                  <p className="p-3 text-center text-xs text-muted-foreground">
                    Nenhuma transação sem recorrência encontrada.
                  </p>
                ) : (
                  <ul className="divide-y text-sm">
                    {(candidatasCriacao.data ?? []).map((trx) => {
                      const selecionada = transacaoSelecionada?.id === trx.id
                      return (
                        <li key={trx.id}>
                          <button
                            type="button"
                            className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors ${
                              selecionada ? 'bg-primary/10 font-medium' : 'hover:bg-muted/50'
                            }`}
                            onClick={() => selecionarTransacaoOrigem(trx)}
                          >
                            <div className="min-w-0">
                              <div className="truncate">
                                {trx.nomeExibicao ?? trx.estabelecimento}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {formatarData(trx.dataCompra)} · {trx.contaNome}
                              </div>
                            </div>
                            <MoneyText value={Number(trx.valor)} className="shrink-0 text-xs" />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>

            {transacaoSelecionada !== null ? (
              <div className="space-y-3 rounded-lg border p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  2. Configurar recorrência ({formatarData(transacaoSelecionada.dataCompra)} ·{' '}
                  {transacaoSelecionada.contaNome})
                </p>

                <div className="space-y-1">
                  <Label htmlFor="nova-rec-desc">Descrição</Label>
                  <Input
                    id="nova-rec-desc"
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="nova-rec-dir">Direção</Label>
                    <select
                      id="nova-rec-dir"
                      className={CLASSE_SELECT}
                      value={direcao}
                      onChange={(e) => {
                        const novaDir = e.target.value as DirecaoRecorrencia
                        setDirecao(novaDir)
                        setTipo(novaDir === 'Receita' ? 'Salario' : 'Conta')
                      }}
                    >
                      <option value="Despesa">Despesa</option>
                      <option value="Receita">Receita</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="nova-rec-nat">Natureza</Label>
                    <select
                      id="nova-rec-nat"
                      className={CLASSE_SELECT}
                      value={natureza}
                      onChange={(e) => setNatureza(e.target.value as NaturezaRecorrencia)}
                    >
                      <option value="Fixa">Fixa (exige justificativa se mudar valor)</option>
                      <option value="Variavel">Variável (média dos últimos 12 meses)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="nova-rec-tipo">Tipo</Label>
                    <select
                      id="nova-rec-tipo"
                      className={CLASSE_SELECT}
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value as TipoRecorrencia)}
                    >
                      {tiposDisponiveis.map((t) => (
                        <option key={t.valor} value={t.valor}>
                          {t.rotulo}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="nova-rec-titular">Titular</Label>
                    <select
                      id="nova-rec-titular"
                      className={CLASSE_SELECT}
                      value={titularId}
                      onChange={(e) => setTitularId(e.target.value)}
                    >
                      <option value="">Compartilhado (todos)</option>
                      {titulares.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={aprenderFuturas}
                    onChange={(e) => setAprenderFuturas(e.target.checked)}
                  />
                  <span>Vincular automaticamente as próximas transações deste estabelecimento</span>
                </label>

                {aprenderFuturas ? (
                  <select
                    aria-label="Escopo do vínculo automático"
                    className={CLASSE_SELECT}
                    value={escopoGlobal ? 'global' : 'conta'}
                    onChange={(e) => setEscopoGlobal(e.target.value === 'global')}
                  >
                    <option value="conta">Somente esta conta</option>
                    <option value="global">Todas as contas</option>
                  </select>
                ) : null}
              </div>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogoCriarAberto(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={
                  criarRecorrencia.isPending ||
                  transacaoSelecionada === null ||
                  descricao.trim() === ''
                }
              >
                {criarRecorrencia.isPending ? 'Criando…' : 'Criar recorrência'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog: Histórico de 12 meses + justificativas + vínculo */}
      {recorrenciaHistorico !== null ? (
        <HistoricoRecorrenciaDialog
          recorrencia={recorrenciaHistorico}
          aoFechar={() => setRecorrenciaHistorico(null)}
        />
      ) : null}
    </Card>
  )
}

interface HistoricoDialogProps {
  readonly recorrencia: RecorrenciaResposta
  readonly aoFechar: () => void
}

function HistoricoRecorrenciaDialog({ recorrencia, aoFechar }: HistoricoDialogProps) {
  const ocorrencias = useOcorrenciasRecorrencia(recorrencia.id, 12)
  const justificar = useJustificarRecorrencia()
  const removerJustificativa = useRemoverJustificativaRecorrencia()
  const vincular = useVincularTransacaoRecorrencia()

  const [justComp, setJustComp] = useState<string | null>(null)
  const [justTipo, setJustTipo] = useState<TipoJustificativaRecorrencia>('Ausencia')
  const [justAlteracao, setJustAlteracao] = useState<TipoAlteracaoValor>('Pontual')
  const [justDescricao, setJustDescricao] = useState('')

  const [vincularComp, setVincularComp] = useState<string | null>(null)
  const [futuroMes, setFuturoMes] = useState('')
  const [futuroDesc, setFuturoDesc] = useState('')

  const candidatasVinculo = useTransacoesParaRecorrencia(
    {
      competencia: vincularComp ?? undefined,
      contaId: recorrencia.contaId,
      apenasSemRecorrencia: true,
    },
    vincularComp !== null,
  )

  function abrirJustificativa(item: OcorrenciaRecorrenciaItem) {
    const tipoJ: TipoJustificativaRecorrencia =
      item.status === 'ValorAlterado' ? 'AlteracaoValor' : 'Ausencia'
    setJustComp(item.competencia)
    setJustTipo(tipoJ)
    setJustAlteracao('Pontual')
    setJustDescricao(
      tipoJ === 'AlteracaoValor'
        ? (item.justificativaValor?.descricao ?? '')
        : (item.justificativaAusencia?.descricao ?? ''),
    )
    setVincularComp(null)
  }

  function salvarJustificativa(e: FormEvent) {
    e.preventDefault()
    if (justComp === null || justDescricao.trim() === '') return
    justificar.mutate(
      {
        recorrenciaId: recorrencia.id,
        competencia: justComp,
        requisicao: {
          tipo: justTipo,
          descricao: justDescricao.trim(),
          ...(justTipo === 'AlteracaoValor' ? { tipoAlteracaoValor: justAlteracao } : {}),
        },
      },
      {
        onSuccess: () => {
          setJustComp(null)
          setJustDescricao('')
        },
      },
    )
  }

  function salvarAusenciaFutura(e: FormEvent) {
    e.preventDefault()
    if (futuroMes.trim() === '' || futuroDesc.trim() === '') return
    justificar.mutate(
      {
        recorrenciaId: recorrencia.id,
        competencia: futuroMes.trim(),
        requisicao: {
          tipo: 'Ausencia',
          descricao: futuroDesc.trim(),
        },
      },
      {
        onSuccess: () => {
          setFuturoMes('')
          setFuturoDesc('')
        },
      },
    )
  }

  const erro = justificar.error ?? removerJustificativa.error ?? vincular.error

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Histórico (12 meses) · {recorrencia.descricao}
          </DialogTitle>
          <DialogDescription>
            {recorrencia.direcao} · {recorrencia.natureza === 'Fixa' ? 'Fixa' : 'Variável'} ·{' '}
            {recorrencia.contaNome}
          </DialogDescription>
        </DialogHeader>

        {erro !== null ? (
          <Alert variant="destructive">
            <AlertCircleIcon aria-hidden="true" />
            <AlertTitle>Erro ao atualizar</AlertTitle>
            <AlertDescription>
              {isApiError(erro) ? problemDetailText(erro) : 'Tente novamente.'}
            </AlertDescription>
          </Alert>
        ) : null}

        {ocorrencias.isPending ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <div className="space-y-4">
            <DataTable
              dados={ocorrencias.data?.ocorrencias ?? []}
              chaveLinha={(item) => item.competencia}
              colunas={criarColunasOcorrenciasHistorico(
                (competencia, tipo) =>
                  removerJustificativa.mutate({
                    recorrenciaId: recorrencia.id,
                    competencia,
                    tipo,
                  }),
                (competencia) => {
                  setVincularComp(competencia)
                  setJustComp(null)
                },
                abrirJustificativa,
              )}
            />

            {justComp !== null ? (
              <form className="space-y-2 rounded-lg border p-3" onSubmit={salvarJustificativa}>
                <p className="text-sm font-medium">
                  Justificar {formatCompetencia(justComp)} (
                  {justTipo === 'AlteracaoValor' ? 'Alteração de valor' : 'Ausência no mês'})
                </p>

                {justTipo === 'AlteracaoValor' ? (
                  <select
                    aria-label="Tipo da alteração de valor"
                    className={CLASSE_SELECT}
                    value={justAlteracao ?? 'Pontual'}
                    onChange={(e) => setJustAlteracao(e.target.value as TipoAlteracaoValor)}
                  >
                    <option value="Pontual">Pontual (só este mês: multa, desconto, pro-rata)</option>
                    <option value="Reajuste">Reajuste (atualizar valor vigente daqui em diante)</option>
                  </select>
                ) : null}

                <Input
                  placeholder="Ex.: Internet paga pelo meu pai / Spotify cancelado neste mês"
                  value={justDescricao}
                  onChange={(e) => setJustDescricao(e.target.value)}
                />

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setJustComp(null)}>
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={justificar.isPending || justDescricao.trim() === ''}
                  >
                    {justificar.isPending ? 'Salvando…' : 'Salvar justificativa'}
                  </Button>
                </div>
              </form>
            ) : null}

            {vincularComp !== null ? (
              <div className="space-y-2 rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">
                    Vincular transação de {formatCompetencia(vincularComp)}
                  </p>
                  <Button type="button" variant="ghost" size="xs" onClick={() => setVincularComp(null)}>
                    Fechar
                  </Button>
                </div>
                {candidatasVinculo.isPending ? (
                  <Skeleton className="h-16" />
                ) : (candidatasVinculo.data ?? []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Nenhuma transação sem recorrência nesta conta e competência.
                  </p>
                ) : (
                  <ul className="divide-y text-sm">
                    {(candidatasVinculo.data ?? []).map((trx) => (
                      <li key={trx.id} className="flex items-center justify-between py-1.5">
                        <div>
                          <div>{trx.nomeExibicao ?? trx.estabelecimento}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatarData(trx.dataCompra)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <MoneyText value={Number(trx.valor)} className="text-xs" />
                          <Button
                            type="button"
                            size="xs"
                            disabled={vincular.isPending}
                            onClick={() =>
                              vincular.mutate(
                                {
                                  recorrenciaId: recorrencia.id,
                                  requisicao: {
                                    transacaoId: trx.id,
                                    aprenderFuturas: false,
                                    escopoGlobal: false,
                                  },
                                },
                                { onSuccess: () => setVincularComp(null) },
                              )
                            }
                          >
                            Vincular
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            <form
              className="grid gap-2 rounded-lg border bg-muted/20 p-3 sm:grid-cols-4"
              onSubmit={salvarAusenciaFutura}
            >
              <div className="sm:col-span-4 text-xs font-medium text-muted-foreground">
                Justificar ausência antecipada (retira o mês da projeção futura)
              </div>
              <Input
                type="month"
                aria-label="Mês futuro para justificar ausência"
                value={futuroMes}
                onChange={(e) => setFuturoMes(e.target.value)}
              />
              <Input
                className="sm:col-span-2"
                placeholder="Ex.: Em janeiro meu pai vai pagar"
                value={futuroDesc}
                onChange={(e) => setFuturoDesc(e.target.value)}
              />
              <Button
                type="submit"
                size="sm"
                variant="outline"
                disabled={justificar.isPending || futuroMes === '' || futuroDesc.trim() === ''}
              >
                Justificar mês
              </Button>
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
