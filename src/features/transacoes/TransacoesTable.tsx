import { useState, type FormEvent } from 'react'
import { EyeIcon } from 'lucide-react'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { MoneyText } from '@/components/MoneyText'
import { StatusBadge } from '@/components/StatusBadge'
import type { CategoriaCatalogo } from '@/lib/api/catalogo'
import { formatCompetencia } from '@/lib/competencia'
import { formatarData, formatarDataHora, formatarPercentual } from '@/lib/formatos'
import type {
  RequisicaoEdicaoTransacao,
  TransacaoResposta,
} from '@/features/transacoes/api'
import {
  esquemaEdicaoTransacao,
  mensagensDeErro,
} from '@/features/transacoes/validacao'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

/** Apenas Pendente e Sugerido aceitam edição (409 nos demais). */
const STATUS_EDITAVEIS: ReadonlySet<string> = new Set(['Pendente', 'Sugerido'])

interface TransacoesTableProps {
  readonly itens: readonly TransacaoResposta[]
  readonly categorias: readonly CategoriaCatalogo[]
  readonly editandoId: string | null
  readonly aoEditar: (id: string, requisicao: RequisicaoEdicaoTransacao) => void
}

export function TransacoesTable({
  itens,
  categorias,
  editandoId,
  aoEditar,
}: TransacoesTableProps) {
  return (
    <div className="overflow-x-auto" data-testid="transacoes-tabela">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Data</TableHead>
            <TableHead>Estabelecimento</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead className="text-right">Valor</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Detalhe</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itens.map((item) => (
            <TransacaoLinha
              key={item.id}
              item={item}
              categorias={categorias}
              editando={editandoId === item.id}
              aoEditar={aoEditar}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

interface TransacaoLinhaProps {
  readonly item: TransacaoResposta
  readonly categorias: readonly CategoriaCatalogo[]
  readonly editando: boolean
  readonly aoEditar: (id: string, requisicao: RequisicaoEdicaoTransacao) => void
}

/**
 * Uma linha da tabela e o diálogo de detalhe/edição que ela abre.
 *
 * O estado do diálogo é local porque a escrita só invalida a lista; o aviso de
 * sucesso e o erro de mutação continuam na página.
 */
function TransacaoLinha({ item, categorias, editando, aoEditar }: TransacaoLinhaProps) {
  const [aberto, setAberto] = useState(false)
  const [estabelecimento, setEstabelecimento] = useState(item.estabelecimento)
  const [categoriaId, setCategoriaId] = useState(item.categoriaId ?? '')
  const [erros, setErros] = useState<Record<string, string>>({})

  const editavel = STATUS_EDITAVEIS.has(item.status)
  const nomeCategoria =
    categorias.find((categoria) => categoria.id === item.categoriaId)?.nome ?? 'Sem categoria'

  function abrir() {
    setErros({})
    setEstabelecimento(item.estabelecimento)
    setCategoriaId(item.categoriaId ?? '')
    setAberto(true)
  }

  function enviarEdicao(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    const resultado = esquemaEdicaoTransacao.safeParse({ estabelecimento })

    if (!resultado.success) {
      setErros(mensagensDeErro(resultado.error))
      return
    }

    setErros({})
    aoEditar(item.id, {
      categoriaId: categoriaId === '' ? null : categoriaId,
      estabelecimento: resultado.data.estabelecimento,
      formaPagamento: item.formaPagamento,
      observacao: item.observacao,
    })
    setAberto(false)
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
      <TableCell className="text-right">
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
      </TableCell>

      <Dialog
        open={aberto}
        onOpenChange={(visivel) => {
          if (!visivel) {
            setAberto(false)
          }
        }}
      >
        <DialogContent data-testid="transacao-detalhe">
          <DialogHeader>
            <DialogTitle>{item.estabelecimento}</DialogTitle>
            <DialogDescription>
              {formatarData(item.data)} · competência {formatCompetencia(item.competencia)}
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
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <StatusBadge status={item.status} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Conta</dt>
              <dd className="break-all">{item.contaId}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Documento de origem</dt>
              <dd className="break-all">{item.documentoId ?? 'Sem documento vinculado'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Score de conciliação</dt>
              <dd>{item.score === null ? 'Sem sugestão' : formatarPercentual(item.score)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Criado em</dt>
              <dd>{formatarDataHora(item.criadoEm)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Conciliado em</dt>
              <dd>
                {item.conciliadoEm === null ? 'Ainda não conciliado' : formatarDataHora(item.conciliadoEm)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Forma de pagamento</dt>
              <dd>{item.formaPagamento ?? 'Não informada'}</dd>
            </div>
          </dl>

          {editavel ? (
            <form className="space-y-3" onSubmit={enviarEdicao} noValidate>
              <div className="space-y-1.5">
                <Label htmlFor={`transacao-${item.id}-estabelecimento`}>Estabelecimento</Label>
                <Input
                  id={`transacao-${item.id}-estabelecimento`}
                  type="text"
                  value={estabelecimento}
                  onChange={(evento) => setEstabelecimento(evento.target.value)}
                />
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
                  <option value="">Sem categoria</option>
                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nome}
                    </option>
                  ))}
                </select>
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
          ) : (
            <p className="text-xs text-muted-foreground">
              Somente lançamentos Pendente ou Sugerido podem ser editados; os demais devolvem
              conflito.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </TableRow>
  )
}
