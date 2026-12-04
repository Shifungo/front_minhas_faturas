import { useMemo, useState, type FormEvent } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'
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
import { Textarea } from '@/components/ui/textarea'
import { MoneyText } from '@/components/MoneyText'
import { StatusBadge } from '@/components/StatusBadge'
import type { CategoriaCatalogo } from '@/lib/api/catalogo'
import { formatarData } from '@/lib/formatos'
import type {
  LancamentoTemporarioResposta,
  RequisicaoEdicaoLancamento,
} from '@/features/lancamentos/api'
import { esquemaEdicao, mensagensDeErro } from '@/features/lancamentos/validacao'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

/** Apenas Pendente e Sugerido podem ser editados ou descartados (409 nos demais). */
const STATUS_EDITAVEIS: ReadonlySet<string> = new Set(['Pendente', 'Sugerido'])

interface LancamentosTableProps {
  readonly itens: readonly LancamentoTemporarioResposta[]
  readonly categorias: readonly CategoriaCatalogo[]
  readonly editandoId: string | null
  readonly descartandoId: string | null
  readonly aoEditar: (id: string, requisicao: RequisicaoEdicaoLancamento) => void
  readonly aoDescartar: (id: string) => void
}

export function LancamentosTable({
  itens,
  categorias,
  editandoId,
  descartandoId,
  aoEditar,
  aoDescartar,
}: LancamentosTableProps) {
  const colunas = useMemo<readonly ColunaDataTable<LancamentoTemporarioResposta>[]>(() => {
    const nomeCategoriaPorId = new Map(categorias.map((c) => [c.id, c.nome]))
    return [
      {
        id: 'data',
        cabecalho: 'Data',
        ordenarPor: (item) => item.data,
      },
      {
        id: 'estabelecimento',
        cabecalho: 'Estabelecimento',
        ordenarPor: (item) => item.estabelecimento,
      },
      {
        id: 'categoria',
        cabecalho: 'Categoria',
        ordenarPor: (item) =>
          item.categoriaId === null
            ? 'Sem categoria'
            : (nomeCategoriaPorId.get(item.categoriaId) ?? 'Sem categoria'),
      },
      {
        id: 'valor',
        cabecalho: 'Valor',
        alinhamento: 'right',
        ordenarPor: (item) => Number(item.valor),
      },
      {
        id: 'status',
        cabecalho: 'Status',
        ordenarPor: (item) => item.status,
      },
      {
        id: 'acoes',
        cabecalho: 'Ações',
        alinhamento: 'right',
      },
    ]
  }, [categorias])

  return (
    <DataTable
      dados={itens}
      colunas={colunas}
      chaveLinha={(item) => item.id}
      renderLinha={(item) => (
        <LancamentoLinha
          key={item.id}
          item={item}
          categorias={categorias}
          editando={editandoId === item.id}
          descartando={descartandoId === item.id}
          aoEditar={aoEditar}
          aoDescartar={aoDescartar}
        />
      )}
    />
  )
}

interface LancamentoLinhaProps {
  readonly item: LancamentoTemporarioResposta
  readonly categorias: readonly CategoriaCatalogo[]
  readonly editando: boolean
  readonly descartando: boolean
  readonly aoEditar: (id: string, requisicao: RequisicaoEdicaoLancamento) => void
  readonly aoDescartar: (id: string) => void
}

/**
 * Uma linha do log, com os dois diálogos que ela controla.
 *
 * O estado dos diálogos é local porque a linha não é desmontada pela escrita —
 * a página só invalida a lista e mantém avisos e erros.
 */
function LancamentoLinha({
  item,
  categorias,
  editando,
  descartando,
  aoEditar,
  aoDescartar,
}: LancamentoLinhaProps) {
  const [dialogoEdicao, setDialogoEdicao] = useState(false)
  const [dialogoDescarte, setDialogoDescarte] = useState(false)
  const [estabelecimento, setEstabelecimento] = useState(item.estabelecimento)
  const [categoriaId, setCategoriaId] = useState(item.categoriaId ?? '')
  const [formaPagamento, setFormaPagamento] = useState(item.formaPagamento ?? '')
  const [observacao, setObservacao] = useState(item.observacao ?? '')
  const [erros, setErros] = useState<Record<string, string>>({})

  const idBase = `lancamento-${item.id}`
  const editavel = STATUS_EDITAVEIS.has(item.status)
  const nomeCategoria =
    categorias.find((categoria) => categoria.id === item.categoriaId)?.nome ?? 'Sem categoria'

  function abrirEdicao() {
    setErros({})
    setEstabelecimento(item.estabelecimento)
    setCategoriaId(item.categoriaId ?? '')
    setFormaPagamento(item.formaPagamento ?? '')
    setObservacao(item.observacao ?? '')
    setDialogoEdicao(true)
  }

  function enviarEdicao(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    const resultado = esquemaEdicao.safeParse({
      estabelecimento,
      categoriaId,
      formaPagamento,
      observacao,
    })

    if (!resultado.success) {
      setErros(mensagensDeErro(resultado.error))
      return
    }

    setErros({})
    const dados = resultado.data
    aoEditar(item.id, {
      categoriaId: dados.categoriaId === '' ? null : dados.categoriaId,
      estabelecimento: dados.estabelecimento,
      formaPagamento: dados.formaPagamento.trim() === '' ? null : dados.formaPagamento.trim(),
      observacao: dados.observacao.trim() === '' ? null : dados.observacao.trim(),
    })
    setDialogoEdicao(false)
  }

  function confirmarDescarte() {
    aoDescartar(item.id)
    setDialogoDescarte(false)
  }

  return (
    <TableRow>
      <TableCell>{formatarData(item.data)}</TableCell>
      <TableCell className="max-w-56 truncate whitespace-normal">
        {item.estabelecimento}
      </TableCell>
      <TableCell className="max-w-40 truncate whitespace-normal">{nomeCategoria}</TableCell>
      <TableCell className="text-right">
        <MoneyText value={Number(item.valor)} />
      </TableCell>
      <TableCell>
        <StatusBadge status={item.status} />
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!editavel}
            onClick={abrirEdicao}
            aria-label={`Editar ${item.estabelecimento}`}
          >
            <PencilIcon aria-hidden="true" />
            Editar
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!editavel}
            onClick={() => setDialogoDescarte(true)}
            aria-label={`Descartar ${item.estabelecimento}`}
          >
            <Trash2Icon aria-hidden="true" />
            Descartar
          </Button>
        </div>
      </TableCell>

      <Dialog
        open={dialogoEdicao}
        onOpenChange={(aberto) => {
          if (!aberto) {
            setDialogoEdicao(false)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar lançamento</DialogTitle>
            <DialogDescription>
              {formatarData(item.data)} · {item.estabelecimento}
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-3" onSubmit={enviarEdicao} noValidate>
            <div className="space-y-1.5">
              <Label htmlFor={`${idBase}-estabelecimento`}>Estabelecimento</Label>
              <Input
                id={`${idBase}-estabelecimento`}
                type="text"
                value={estabelecimento}
                onChange={(evento) => setEstabelecimento(evento.target.value)}
              />
              {erros.estabelecimento ? (
                <p className="text-xs text-destructive">{erros.estabelecimento}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${idBase}-categoria`}>Categoria</Label>
              <select
                id={`${idBase}-categoria`}
                className={CLASSE_SELECT}
                value={categoriaId}
                onChange={(evento) => setCategoriaId(evento.target.value)}
              >
                <option value="">Sem categoria</option>
                {categorias.map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>
                    {categoria.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${idBase}-forma`}>Forma de pagamento</Label>
              <Input
                id={`${idBase}-forma`}
                type="text"
                value={formaPagamento}
                onChange={(evento) => setFormaPagamento(evento.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${idBase}-observacao`}>Observação</Label>
              <Textarea
                id={`${idBase}-observacao`}
                rows={2}
                value={observacao}
                onChange={(evento) => setObservacao(evento.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogoEdicao(false)}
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
        open={dialogoDescarte}
        onOpenChange={(aberto) => {
          if (!aberto) {
            setDialogoDescarte(false)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Descartar lançamento</DialogTitle>
            <DialogDescription>
              O lançamento sai do fluxo de conciliação, mas o log do documento continua intacto.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogoDescarte(false)}
              disabled={descartando}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmarDescarte}
              disabled={descartando}
            >
              {descartando ? 'Descartando…' : 'Descartar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TableRow>
  )
}
