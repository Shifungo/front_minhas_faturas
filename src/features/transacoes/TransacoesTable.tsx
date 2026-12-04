import { useState, type FormEvent } from 'react'
import { ArrowRightLeftIcon, BanIcon, EyeIcon, RepeatIcon, RotateCcwIcon } from 'lucide-react'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { TableCell, TableRow } from '@/components/ui/table'
import { MoneyText } from '@/components/MoneyText'
import { StatusBadge } from '@/components/StatusBadge'
import type { CategoriaCatalogo, ContaCatalogo, TitularCatalogo } from '@/lib/api/catalogo'
import { formatCompetencia } from '@/lib/competencia'
import { formatarData, formatarDataHora, formatarPercentual } from '@/lib/formatos'
import type {
  DirecaoRecorrencia,
  NaturezaRecorrencia,
  RecorrenciaResumoTransacao,
  RequisicaoCriarRecorrenciaTransacao,
  RequisicaoEdicaoTransacao,
  TipoRecorrencia,
  TransacaoResposta,
} from '@/features/transacoes/api'
import {
  esquemaEdicaoTransacao,
  mensagensDeErro,
} from '@/features/transacoes/validacao'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

const ROTULO_TIPO_TRANSACAO: Record<string, string> = {
  Compra: 'Compra / Saída',
  Estorno: 'Estorno',
  Pagamento: 'Pagamento de fatura',
  Tarifa: 'Tarifa / IOF',
  Juros: 'Juros',
  Credito: 'Crédito / Entrada',
}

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

/** Formata o fluxo origem → destino quando há contrapartida vinculada. */
export function formatarFluxoContrapartida(item: TransacaoResposta): string | null {
  const contrapartida = item.contaContrapartidaNome
  if (contrapartida === null || contrapartida === undefined || contrapartida === '') {
    return null
  }

  const valorNumerico = Number(item.valor)
  if (item.tipoTransacao === 'Pagamento' || valorNumerico < 0) {
    return `${item.contaNome} → ${contrapartida}`
  }

  return `${contrapartida} → ${item.contaNome}`
}

interface TransacoesTableProps {
  readonly itens: readonly TransacaoResposta[]
  readonly categorias: readonly CategoriaCatalogo[]
  readonly contas: readonly ContaCatalogo[]
  readonly titulares?: readonly TitularCatalogo[]
  readonly recorrencias?: readonly RecorrenciaResumoTransacao[]
  readonly editandoId: string | null
  readonly criandoRecorrencia?: boolean
  readonly aoEditar: (id: string, requisicao: RequisicaoEdicaoTransacao) => void
  readonly aoCriarRecorrencia?: (requisicao: RequisicaoCriarRecorrenciaTransacao) => void
}

const TAMANHO_MAXIMO_MOTIVO_IGNORADA = 200

const COLUNAS_TRANSACOES: readonly ColunaDataTable<TransacaoResposta>[] = [
  {
    id: 'dataCompra',
    cabecalho: 'Data',
    ordenarPor: (item) => item.dataCompra,
  },
  {
    id: 'estabelecimento',
    cabecalho: 'Estabelecimento',
    ordenarPor: (item) => item.nomeExibicao ?? item.estabelecimento,
  },
  {
    id: 'conta',
    cabecalho: 'Conta / Fluxo',
    ordenarPor: (item) => formatarFluxoContrapartida(item) ?? item.contaNome,
  },
  {
    id: 'categoria',
    cabecalho: 'Categoria',
    ordenarPor: (item) => item.categoriaNome,
  },
  {
    id: 'valor',
    cabecalho: 'Valor',
    alinhamento: 'right',
    ordenarPor: (item) => Number(item.valor),
  },
  {
    id: 'revisao',
    cabecalho: 'Revisão',
    ordenarPor: (item) => item.revisaoStatus,
  },
  {
    id: 'acoes',
    cabecalho: 'Ações',
    alinhamento: 'right',
  },
]

export function TransacoesTable({
  itens,
  categorias,
  contas,
  titulares = [],
  recorrencias = [],
  editandoId,
  criandoRecorrencia = false,
  aoEditar,
  aoCriarRecorrencia,
}: TransacoesTableProps) {
  return (
    <DataTable
      dados={itens}
      colunas={COLUNAS_TRANSACOES}
      chaveLinha={(item) => item.id}
      testId="transacoes-tabela"
      renderLinha={(item) => (
        <TransacaoLinha
          key={item.id}
          item={item}
          categorias={categorias}
          contas={contas}
          titulares={titulares}
          recorrencias={recorrencias}
          editando={editandoId === item.id}
          criandoRecorrencia={criandoRecorrencia}
          aoEditar={aoEditar}
          aoCriarRecorrencia={aoCriarRecorrencia}
        />
      )}
    />
  )
}

interface TransacaoLinhaProps {
  readonly item: TransacaoResposta
  readonly categorias: readonly CategoriaCatalogo[]
  readonly contas: readonly ContaCatalogo[]
  readonly titulares: readonly TitularCatalogo[]
  readonly recorrencias: readonly RecorrenciaResumoTransacao[]
  readonly editando: boolean
  readonly criandoRecorrencia: boolean
  readonly aoEditar: (id: string, requisicao: RequisicaoEdicaoTransacao) => void
  readonly aoCriarRecorrencia?: (requisicao: RequisicaoCriarRecorrenciaTransacao) => void
}

function TransacaoLinha({
  item,
  categorias,
  contas,
  titulares,
  recorrencias,
  editando,
  criandoRecorrencia,
  aoEditar,
  aoCriarRecorrencia,
}: TransacaoLinhaProps) {
  const nomePrincipal = item.nomeExibicao ?? item.estabelecimento
  const foiRenomeada =
    item.nomeExibicao !== null &&
    item.nomeExibicao !== undefined &&
    item.nomeExibicao !== item.estabelecimento

  const [aberto, setAberto] = useState(false)
  const [nomeExibicao, setNomeExibicao] = useState(nomePrincipal)
  const [categoriaId, setCategoriaId] = useState(item.categoriaId)
  const [contaContrapartidaId, setContaContrapartidaId] = useState(
    item.contaContrapartidaId ?? '',
  )
  const [recorrenciaId, setRecorrenciaId] = useState(item.recorrenciaId ?? '')
  const [aplicarFuturas, setAplicarFuturas] = useState(false)
  const [escopoGlobal, setEscopoGlobal] = useState(false)
  const [aplicarAnteriores, setAplicarAnteriores] = useState(false)
  const [erros, setErros] = useState<Record<string, string>>({})

  // Sub-formulário "Tornar recorrente"
  const [criandoNovaRec, setCriandoNovaRec] = useState(false)
  const [recDescricao, setRecDescricao] = useState(nomePrincipal)
  const [recDirecao, setRecDirecao] = useState<DirecaoRecorrencia>(
    item.tipoTransacao === 'Credito' ? 'Receita' : 'Despesa',
  )
  const [recNatureza, setRecNatureza] = useState<NaturezaRecorrencia>('Fixa')
  const [recTipo, setRecTipo] = useState<TipoRecorrencia>(
    item.tipoTransacao === 'Credito' ? 'Salario' : 'Conta',
  )
  const [recTitularId, setRecTitularId] = useState('')
  const [recAprenderFuturas, setRecAprenderFuturas] = useState(true)
  const [recEscopoGlobal, setRecEscopoGlobal] = useState(false)

  // Diálogo "Ignorar nos cálculos" / "Reativar"
  const [dialogoIgnorarAberto, setDialogoIgnorarAberto] = useState(false)
  const [motivoIgnorada, setMotivoIgnorada] = useState('')
  const [ignorarAplicarFuturas, setIgnorarAplicarFuturas] = useState(false)
  const [ignorarAplicarAnteriores, setIgnorarAplicarAnteriores] = useState(false)
  const [ignorarEscopoGlobal, setIgnorarEscopoGlobal] = useState(false)

  const fluxo = formatarFluxoContrapartida(item)
  const outrasContas = contas.filter((conta) => conta.id !== item.contaId)

  function abrirDialogoIgnorar() {
    setMotivoIgnorada('')
    setIgnorarAplicarFuturas(false)
    setIgnorarAplicarAnteriores(false)
    setIgnorarEscopoGlobal(false)
    setDialogoIgnorarAberto(true)
  }

  function enviarAlteracaoIgnorar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const desejaIgnorar = !item.ignoradaEmCalculos
    const motivoLimpo = motivoIgnorada.trim()
    const propaga = ignorarAplicarFuturas || ignorarAplicarAnteriores

    const payload: RequisicaoEdicaoTransacao = {
      limparContrapartida: false,
      limparNomeExibicao: false,
      limparRecorrencia: false,
      aplicarFuturas: ignorarAplicarFuturas,
      escopoGlobal: propaga ? ignorarEscopoGlobal : false,
      aplicarAnteriores: ignorarAplicarAnteriores,
      ignoradaEmCalculos: desejaIgnorar,
      motivoIgnorada: desejaIgnorar ? (motivoLimpo === '' ? null : motivoLimpo) : null,
    }

    aoEditar(item.id, payload)
    setDialogoIgnorarAberto(false)
  }

  function abrir() {
    const atual = item.nomeExibicao ?? item.estabelecimento
    const direcaoInicial: DirecaoRecorrencia =
      item.tipoTransacao === 'Credito' ? 'Receita' : 'Despesa'
    setErros({})
    setNomeExibicao(atual)
    setCategoriaId(item.categoriaId)
    setContaContrapartidaId(item.contaContrapartidaId ?? '')
    setRecorrenciaId(item.recorrenciaId ?? '')
    setAplicarFuturas(false)
    setEscopoGlobal(false)
    setAplicarAnteriores(false)
    setCriandoNovaRec(false)
    setRecDescricao(atual)
    setRecDirecao(direcaoInicial)
    setRecNatureza('Fixa')
    setRecTipo(direcaoInicial === 'Receita' ? 'Salario' : 'Conta')
    setRecTitularId('')
    setRecAprenderFuturas(true)
    setRecEscopoGlobal(false)
    setAberto(true)
  }

  function enviarEdicao(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    const resultado = esquemaEdicaoTransacao.safeParse({ estabelecimento: nomeExibicao })

    if (!resultado.success) {
      setErros(mensagensDeErro(resultado.error))
      return
    }

    setErros({})

    const contrapartidaAnterior = item.contaContrapartidaId ?? ''
    const contrapartidaMudou = contaContrapartidaId !== contrapartidaAnterior

    const recorrenciaAnterior = item.recorrenciaId ?? ''
    const recorrenciaMudou = recorrenciaId !== recorrenciaAnterior

    const payload: RequisicaoEdicaoTransacao = {
      categoriaId,
      estabelecimento: resultado.data.estabelecimento,
      nomeExibicao: resultado.data.estabelecimento,
      limparNomeExibicao: false,
      aplicarFuturas,
      escopoGlobal,
      aplicarAnteriores,
      limparContrapartida: contrapartidaMudou && contaContrapartidaId === '',
      ...(contrapartidaMudou && contaContrapartidaId !== ''
        ? { contaContrapartidaId }
        : {}),
      limparRecorrencia: recorrenciaMudou && recorrenciaId === '',
      ...(recorrenciaMudou && recorrenciaId !== '' ? { recorrenciaId } : {}),
    }

    aoEditar(item.id, payload)
    setAberto(false)
  }

  function confirmarTornarRecorrente() {
    if (aoCriarRecorrencia === undefined || recDescricao.trim() === '') return
    aoCriarRecorrencia({
      transacaoOrigemId: item.id,
      direcao: recDirecao,
      natureza: recNatureza,
      tipo: recTipo,
      descricao: recDescricao.trim(),
      categoriaId,
      titularId: recTitularId === '' ? null : recTitularId,
      aprenderRegraFuturas: recAprenderFuturas,
      escopoGlobal: recEscopoGlobal,
    })
    setCriandoNovaRec(false)
    setAberto(false)
  }

  const tiposDisponiveis = recDirecao === 'Receita' ? TIPOS_RECEITA : TIPOS_DESPESA

  return (
    <TableRow className={item.ignoradaEmCalculos ? 'bg-muted/30 text-muted-foreground' : undefined}>
      <TableCell>{formatarData(item.dataCompra)}</TableCell>
      <TableCell className="max-w-56 whitespace-normal">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium">{nomePrincipal}</span>
            {item.ignoradaEmCalculos ? (
              <Badge
                variant="outline"
                className="gap-1 text-[10px]"
                title={item.motivoIgnorada ?? 'Ignorada nos cálculos'}
                data-testid="transacao-badge-ignorada"
              >
                <BanIcon className="size-3" aria-hidden="true" />
                Ignorada
              </Badge>
            ) : null}
            {item.recorrenciaDescricao !== null &&
            item.recorrenciaDescricao !== undefined &&
            item.recorrenciaDescricao !== '' ? (
              <Badge variant="secondary" className="gap-1 text-[10px]">
                <RepeatIcon className="size-3" aria-hidden="true" />
                {item.recorrenciaDescricao}
              </Badge>
            ) : null}
          </div>
          {foiRenomeada ? (
            <p className="text-xs text-muted-foreground">{item.estabelecimento}</p>
          ) : null}
        </div>
      </TableCell>
      <TableCell className="max-w-56 whitespace-normal">
        {fluxo !== null ? (
          <span
            className="inline-flex items-center gap-1 text-xs font-medium text-foreground"
            data-testid="transacao-fluxo"
          >
            <ArrowRightLeftIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
            {fluxo}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">{item.contaNome}</span>
        )}
      </TableCell>
      <TableCell className="max-w-40 truncate whitespace-normal">{item.categoriaNome}</TableCell>
      <TableCell className="text-right">
        <span className={item.ignoradaEmCalculos ? 'line-through opacity-70' : undefined}>
          <MoneyText value={Number(item.valor)} />
        </span>
      </TableCell>
      <TableCell>
        <StatusBadge status={item.revisaoStatus} />
      </TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={editando}
            onClick={abrirDialogoIgnorar}
            aria-label={
              item.ignoradaEmCalculos
                ? `Reativar ${item.estabelecimento} nos cálculos`
                : `Ignorar ${item.estabelecimento} nos cálculos`
            }
          >
            {item.ignoradaEmCalculos ? (
              <>
                <RotateCcwIcon aria-hidden="true" />
                Reativar
              </>
            ) : (
              <>
                <BanIcon aria-hidden="true" />
                Ignorar
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={abrir}
            aria-label={`Detalhe de ${item.estabelecimento}`}
          >
            <EyeIcon aria-hidden="true" />
            Detalhe
          </Button>
        </div>
      </TableCell>

      <Dialog
        open={aberto}
        onOpenChange={(visivel) => {
          if (!visivel) {
            setAberto(false)
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto" data-testid="transacao-detalhe">
          <DialogHeader>
            <DialogTitle>{nomePrincipal}</DialogTitle>
            <DialogDescription>
              {formatarData(item.dataCompra)} · competência {formatCompetencia(item.competencia)}
            </DialogDescription>
          </DialogHeader>

          <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Valor</dt>
              <dd>
                <MoneyText value={Number(item.valor)} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Revisão</dt>
              <dd>
                <StatusBadge status={item.revisaoStatus} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Conta</dt>
              <dd>{item.contaNome}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Fluxo origem ↔ destino</dt>
              <dd>{fluxo ?? 'Sem contrapartida vinculada'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Tipo</dt>
              <dd>{ROTULO_TIPO_TRANSACAO[item.tipoTransacao] ?? item.tipoTransacao}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Confiança</dt>
              <dd>
                {item.confianca === null ? 'Não informada' : formatarPercentual(item.confianca)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Documento de origem</dt>
              <dd className="break-all">{item.documentoId}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Criado em</dt>
              <dd>{formatarDataHora(item.criadoEm)}</dd>
            </div>
            {item.ignoradaEmCalculos ? (
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Cálculos</dt>
                <dd className="space-y-0.5">
                  <span className="font-medium">Ignorada nos cálculos</span>
                  {item.motivoIgnorada ? (
                    <p className="text-xs text-muted-foreground">Motivo: {item.motivoIgnorada}</p>
                  ) : null}
                  {item.ignoradaEm ? (
                    <p className="text-xs text-muted-foreground">
                      Ignorada em {formatarDataHora(item.ignoradaEm)}
                    </p>
                  ) : null}
                </dd>
              </div>
            ) : null}
          </dl>

          <form className="space-y-3" onSubmit={enviarEdicao} noValidate>
            <div className="space-y-1.5">
              <Label htmlFor={`transacao-${item.id}-estabelecimento`}>
                Estabelecimento (nome de exibição)
              </Label>
              <Input
                id={`transacao-${item.id}-estabelecimento`}
                type="text"
                value={nomeExibicao}
                onChange={(evento) => setNomeExibicao(evento.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Original na fatura (match exato): <code>{item.estabelecimento}</code>
              </p>
              {erros.estabelecimento ? (
                <p className="text-xs text-destructive">{erros.estabelecimento}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`transacao-${item.id}-categoria`}>Categoria</Label>
              <select
                id={`transacao-${item.id}-categoria`}
                className={CLASSE_SELECT}
                value={categoriaId}
                onChange={(evento) => setCategoriaId(evento.target.value)}
              >
                {categorias.map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>
                    {categoria.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 rounded-lg border p-3 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={aplicarFuturas}
                  onChange={(evento) => setAplicarFuturas(evento.target.checked)}
                />
                <span>Aplicar a futuras transações deste estabelecimento</span>
              </label>

              {aplicarFuturas ? (
                <div className="pl-6">
                  <Label htmlFor={`transacao-${item.id}-escopo`} className="text-xs">
                    Escopo da regra
                  </Label>
                  <select
                    id={`transacao-${item.id}-escopo`}
                    className={`mt-1 ${CLASSE_SELECT}`}
                    value={escopoGlobal ? 'global' : 'conta'}
                    onChange={(evento) => setEscopoGlobal(evento.target.value === 'global')}
                  >
                    <option value="conta">Somente esta conta</option>
                    <option value="global">Todas as contas</option>
                  </select>
                </div>
              ) : null}

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={aplicarAnteriores}
                  onChange={(evento) => setAplicarAnteriores(evento.target.checked)}
                />
                <span>Aplicar também às transações já importadas</span>
              </label>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`transacao-${item.id}-contrapartida`}>Conta de contrapartida</Label>
              <select
                id={`transacao-${item.id}-contrapartida`}
                className={CLASSE_SELECT}
                value={contaContrapartidaId}
                onChange={(evento) => setContaContrapartidaId(evento.target.value)}
              >
                <option value="">Nenhuma</option>
                {outrasContas.map((conta) => (
                  <option key={conta.id} value={conta.id}>
                    {conta.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={`transacao-${item.id}-recorrencia`}>Recorrência</Label>
                {aoCriarRecorrencia !== undefined &&
                (item.recorrenciaId === null || item.recorrenciaId === undefined) ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setCriandoNovaRec((atual) => !atual)}
                  >
                    <RepeatIcon aria-hidden="true" />
                    {criandoNovaRec ? 'Cancelar nova' : 'Tornar recorrente'}
                  </Button>
                ) : null}
              </div>

              {!criandoNovaRec ? (
                <select
                  id={`transacao-${item.id}-recorrencia`}
                  className={CLASSE_SELECT}
                  value={recorrenciaId}
                  onChange={(evento) => setRecorrenciaId(evento.target.value)}
                >
                  <option value="">Não recorrente</option>
                  {recorrencias.map((rec) => (
                    <option key={rec.id} value={rec.id}>
                      {rec.descricao} ({rec.direcao} · {rec.natureza})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="space-y-2 pt-1 text-sm">
                  <div className="space-y-1">
                    <Label htmlFor={`rec-desc-${item.id}`} className="text-xs">
                      Descrição da recorrência
                    </Label>
                    <Input
                      id={`rec-desc-${item.id}`}
                      value={recDescricao}
                      onChange={(e) => setRecDescricao(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label htmlFor={`rec-dir-${item.id}`} className="text-xs">
                        Direção
                      </Label>
                      <select
                        id={`rec-dir-${item.id}`}
                        className={CLASSE_SELECT}
                        value={recDirecao}
                        onChange={(e) => {
                          const novaDir = e.target.value as DirecaoRecorrencia
                          setRecDirecao(novaDir)
                          setRecTipo(novaDir === 'Receita' ? 'Salario' : 'Conta')
                        }}
                      >
                        <option value="Despesa">Despesa</option>
                        <option value="Receita">Receita</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`rec-nat-${item.id}`} className="text-xs">
                        Natureza
                      </Label>
                      <select
                        id={`rec-nat-${item.id}`}
                        className={CLASSE_SELECT}
                        value={recNatureza}
                        onChange={(e) => setRecNatureza(e.target.value as NaturezaRecorrencia)}
                      >
                        <option value="Fixa">Fixa (alerta se valor mudar)</option>
                        <option value="Variavel">Variável (média 12 meses)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label htmlFor={`rec-tipo-${item.id}`} className="text-xs">
                        Tipo
                      </Label>
                      <select
                        id={`rec-tipo-${item.id}`}
                        className={CLASSE_SELECT}
                        value={recTipo}
                        onChange={(e) => setRecTipo(e.target.value as TipoRecorrencia)}
                      >
                        {tiposDisponiveis.map((t) => (
                          <option key={t.valor} value={t.valor}>
                            {t.rotulo}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`rec-titular-${item.id}`} className="text-xs">
                        Titular
                      </Label>
                      <select
                        id={`rec-titular-${item.id}`}
                        className={CLASSE_SELECT}
                        value={recTitularId}
                        onChange={(e) => setRecTitularId(e.target.value)}
                      >
                        <option value="">Compartilhado</option>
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
                      checked={recAprenderFuturas}
                      onChange={(e) => setRecAprenderFuturas(e.target.checked)}
                    />
                    <span>Vincular automaticamente as próximas cobranças deste estabelecimento</span>
                  </label>

                  {recAprenderFuturas ? (
                    <select
                      aria-label="Escopo da regra de recorrência"
                      className={CLASSE_SELECT}
                      value={recEscopoGlobal ? 'global' : 'conta'}
                      onChange={(e) => setRecEscopoGlobal(e.target.value === 'global')}
                    >
                      <option value="conta">Somente esta conta</option>
                      <option value="global">Todas as contas</option>
                    </select>
                  ) : null}

                  <Button
                    type="button"
                    size="sm"
                    disabled={criandoRecorrencia || recDescricao.trim() === ''}
                    onClick={confirmarTornarRecorrente}
                  >
                    {criandoRecorrencia ? 'Criando…' : 'Criar recorrência a partir desta transação'}
                  </Button>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAberto(false)}
                disabled={editando}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={editando}>
                {editando ? 'Salvando…' : 'Salvar alterações'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialogoIgnorarAberto}
        onOpenChange={(visivel) => {
          if (!visivel && !editando) {
            setDialogoIgnorarAberto(false)
          }
        }}
      >
        <DialogContent data-testid="transacao-ignorar-dialogo">
          <DialogHeader>
            <DialogTitle>
              {item.ignoradaEmCalculos
                ? 'Reativar transação nos cálculos'
                : 'Ignorar transação nos cálculos'}
            </DialogTitle>
            <DialogDescription>
              {item.ignoradaEmCalculos
                ? `"${nomePrincipal}" voltará a contar na soma da fatura, relatórios, fluxo de caixa e alertas.`
                : `"${nomePrincipal}" continuará registrada para auditoria, mas deixará de contar na soma da fatura, relatórios, fluxo de caixa, recorrências e alertas.`}
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4" onSubmit={enviarAlteracaoIgnorar}>
            {item.ignoradaEmCalculos ? (
              item.motivoIgnorada ? (
                <p className="rounded-lg border bg-muted/40 p-2.5 text-xs text-muted-foreground">
                  Motivo registrado: <strong className="text-foreground">{item.motivoIgnorada}</strong>
                </p>
              ) : null
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor={`transacao-${item.id}-motivo-ignorada`}>Motivo (opcional)</Label>
                <Input
                  id={`transacao-${item.id}-motivo-ignorada`}
                  type="text"
                  maxLength={TAMANHO_MAXIMO_MOTIVO_IGNORADA}
                  placeholder="Ex.: Pagamento da fatura anterior impresso como item"
                  value={motivoIgnorada}
                  onChange={(evento) => setMotivoIgnorada(evento.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Máximo de {TAMANHO_MAXIMO_MOTIVO_IGNORADA} caracteres.
                </p>
              </div>
            )}

            <div className="space-y-2 rounded-lg border p-3 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={ignorarAplicarFuturas}
                  onChange={(evento) => setIgnorarAplicarFuturas(evento.target.checked)}
                />
                <span>
                  {item.ignoradaEmCalculos
                    ? 'Atualizar regra para considerar as próximas deste estabelecimento'
                    : 'Aplicar nas próximas transações deste estabelecimento'}
                </span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={ignorarAplicarAnteriores}
                  onChange={(evento) => setIgnorarAplicarAnteriores(evento.target.checked)}
                />
                <span>
                  {item.ignoradaEmCalculos
                    ? 'Reativar também nas transações já importadas'
                    : 'Aplicar também nas transações já importadas'}
                </span>
              </label>

              {ignorarAplicarFuturas || ignorarAplicarAnteriores ? (
                <div className="pl-6 pt-1">
                  <Label htmlFor={`transacao-${item.id}-escopo-ignorar`} className="text-xs">
                    Escopo da regra
                  </Label>
                  <select
                    id={`transacao-${item.id}-escopo-ignorar`}
                    className={`mt-1 ${CLASSE_SELECT}`}
                    value={ignorarEscopoGlobal ? 'global' : 'conta'}
                    onChange={(evento) => setIgnorarEscopoGlobal(evento.target.value === 'global')}
                  >
                    <option value="conta">Somente esta conta</option>
                    <option value="global">Todas as contas</option>
                  </select>
                </div>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogoIgnorarAberto(false)}
                disabled={editando}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={editando}>
                {editando
                  ? 'Salvando…'
                  : item.ignoradaEmCalculos
                    ? 'Reativar nos cálculos'
                    : 'Ignorar nos cálculos'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </TableRow>
  )
}
