import { useState } from 'react'
import { AlertTriangleIcon, CheckCircle2Icon, FileTextIcon, XIcon } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { rotuloContaCatalogo } from '@/lib/api/catalogo'
import type { TransacaoFiltro } from '@/lib/api/query-keys'
import { formatCompetencia } from '@/lib/competencia'
import { isApiError, problemDetailText } from '@/lib/problem-details'
import { TransacoesTable } from '@/features/transacoes/TransacoesTable'
import {
  TAMANHO_PAGINA_TRANSACOES,
  type RequisicaoCriarRecorrenciaTransacao,
  type RequisicaoEdicaoTransacao,
} from '@/features/transacoes/api'
import {
  useCatalogoDasTransacoes,
  useCriarRecorrenciaDaTransacao,
  useEditarTransacao,
  useRecorrenciasParaTransacoes,
  useTransacoes,
} from '@/features/transacoes/queries'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

const OPCOES_REVISAO = [
  { valor: '', rotulo: 'Todas' },
  { valor: 'AutoAprovado', rotulo: 'Auto-aprovado' },
  { valor: 'Pendente', rotulo: 'Pendente' },
  { valor: 'Aprovado', rotulo: 'Aprovado' },
  { valor: 'Corrigido', rotulo: 'Corrigido' },
] as const

const OPCOES_IGNORADA = [
  { valor: '', rotulo: 'Todas' },
  { valor: 'false', rotulo: 'Somente consideradas' },
  { valor: 'true', rotulo: 'Somente ignoradas' },
] as const

function descreverTotal(total: number): string {
  return total === 1 ? '1 transação' : `${total} transações`
}

interface TransacoesPageProps {
  readonly competencia: string | null
  readonly documentoId?: string | null
  readonly documentoRotulo?: string | null
  readonly aoLimparDocumento?: () => void
  readonly embutida?: boolean
}

/**
 * Visão consolidada da competência (`docs/04-api.md` §4.3 e Fase 8B).
 *
 * Lista paginada sobre `GET /api/transacoes` com fluxo origem ↔ destino,
 * filtros de conta, documento e revisão, e edição manual de categoria,
 * estabelecimento e conta de contrapartida.
 */
export function TransacoesPage({
  competencia,
  documentoId = null,
  documentoRotulo = null,
  aoLimparDocumento,
  embutida = false,
}: TransacoesPageProps) {
  const [revisao, setRevisao] = useState('')
  const [contaId, setContaId] = useState('')
  const [ignorada, setIgnorada] = useState('')
  const [pagina, setPagina] = useState(1)
  const [mensagem, setMensagem] = useState<string | null>(null)

  const filtro: TransacaoFiltro = {
    ...(competencia === null ? {} : { competencia }),
    ...(contaId === '' ? {} : { contaId }),
    ...(documentoId === null || documentoId === '' ? {} : { documentoId }),
    ...(revisao === '' ? {} : { revisao }),
    ...(ignorada === '' ? {} : { ignorada: ignorada === 'true' }),
    pagina,
    tamanhoPagina: TAMANHO_PAGINA_TRANSACOES,
  }

  const lista = useTransacoes(filtro)
  const catalogo = useCatalogoDasTransacoes()
  const recorrencias = useRecorrenciasParaTransacoes()
  const editar = useEditarTransacao()
  const criarRecorrencia = useCriarRecorrenciaDaTransacao()

  const categorias = catalogo.data?.categorias ?? []
  const contas = catalogo.data?.contas ?? []
  const titulares = catalogo.data?.titulares ?? []
  const listaRecorrencias = recorrencias.data ?? []
  const itens = lista.data?.itens ?? []
  const total = lista.data === undefined ? null : Number(lista.data.total)
  const totalPaginas =
    lista.data === undefined
      ? 1
      : Math.max(1, Math.ceil(Number(lista.data.total) / Number(lista.data.tamanhoPagina)))

  function salvar(id: string, requisicao: RequisicaoEdicaoTransacao) {
    setMensagem(null)
    editar.mutate(
      { id, requisicao },
      {
        onSuccess: () => {
          if (requisicao.ignoradaEmCalculos === true) {
            setMensagem('Transação ignorada nos cálculos.')
          } else if (requisicao.ignoradaEmCalculos === false) {
            setMensagem('Transação reativada nos cálculos.')
          } else {
            setMensagem('Transação atualizada.')
          }
        },
      },
    )
  }

  function tornarRecorrente(requisicao: RequisicaoCriarRecorrenciaTransacao) {
    setMensagem(null)
    criarRecorrencia.mutate(requisicao, {
      onSuccess: (criada) => setMensagem(`Recorrência "${criada.descricao}" criada e vinculada.`),
    })
  }

  function renderizarLista() {
    if (lista.isPending) {
      return <Skeleton className="h-32 w-full" />
    }

    if (lista.isError) {
      return <ErrorState erro={lista.error} aoTentarNovamente={() => void lista.refetch()} />
    }

    if (itens.length === 0) {
      return (
        <EmptyState
          titulo="Nenhuma transação nesta competência"
          descricao="Ajuste os filtros ou envie um documento pela ingestão."
        />
      )
    }

    return (
      <div className="space-y-3">
        <TransacoesTable
          itens={itens}
          categorias={categorias}
          contas={contas}
          titulares={titulares}
          recorrencias={listaRecorrencias}
          editandoId={editar.isPending ? (editar.variables?.id ?? null) : null}
          criandoRecorrencia={criarRecorrencia.isPending}
          aoEditar={salvar}
          aoCriarRecorrencia={tornarRecorrente}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            Página {lista.data?.pagina ?? pagina} de {totalPaginas}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagina <= 1 || lista.isFetching}
              onClick={() => setPagina((atual) => Math.max(1, atual - 1))}
            >
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagina >= totalPaginas || lista.isFetching}
              onClick={() => setPagina((atual) => atual + 1)}
            >
              Próxima
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const competenciaExibida =
    competencia === null ? 'todas as competências' : formatCompetencia(competencia)

  return (
    <div className="space-y-6">
      {embutida ? null : (
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold">Transações</h1>
          <p className="text-sm text-muted-foreground">
            Visão consolidada de {competenciaExibida}: movimentações extraídas, fluxo origem ↔
            destino e ajuste manual de categoria, estabelecimento e contrapartida.
          </p>
        </header>
      )}

      {documentoId !== null && documentoId !== '' ? (
        <Alert data-testid="filtro-documento-ativo">
          <FileTextIcon aria-hidden="true" />
          <AlertTitle>Filtrando transações do documento</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{documentoRotulo ?? documentoId}</span>
            {aoLimparDocumento ? (
              <Button type="button" variant="outline" size="xs" onClick={aoLimparDocumento}>
                <XIcon aria-hidden="true" />
                Limpar filtro de documento
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      {mensagem ? (
        <Alert>
          <CheckCircle2Icon aria-hidden="true" />
          <AlertTitle>Ação concluída</AlertTitle>
          <AlertDescription>{mensagem}</AlertDescription>
        </Alert>
      ) : null}

      {editar.isError || criarRecorrencia.isError ? (
        <Alert variant="destructive" data-testid="transacoes-erro">
          <AlertTriangleIcon aria-hidden="true" />
          <AlertTitle>Não foi possível salvar a transação</AlertTitle>
          <AlertDescription>
            {(() => {
              const err = editar.error ?? criarRecorrencia.error
              return isApiError(err) ? problemDetailText(err) : 'Tente novamente.'
            })()}
          </AlertDescription>
        </Alert>
      ) : null}

      {catalogo.isError ? (
        <Alert variant="destructive">
          <AlertTriangleIcon aria-hidden="true" />
          <AlertTitle>Catálogo indisponível</AlertTitle>
          <AlertDescription>
            {isApiError(catalogo.error) ? problemDetailText(catalogo.error) : 'Tente novamente.'}
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="filtro-conta-transacao">Filtrar por conta</Label>
              <select
                id="filtro-conta-transacao"
                className={CLASSE_SELECT}
                value={contaId}
                onChange={(evento) => {
                  setContaId(evento.target.value)
                  setPagina(1)
                }}
              >
                <option value="">Todas as contas</option>
                {contas.map((conta) => (
                  <option key={conta.id} value={conta.id}>
                    {rotuloContaCatalogo(conta, titulares)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filtro-revisao-transacao">Filtrar por revisão</Label>
              <select
                id="filtro-revisao-transacao"
                className={CLASSE_SELECT}
                value={revisao}
                onChange={(evento) => {
                  setRevisao(evento.target.value)
                  setPagina(1)
                }}
              >
                {OPCOES_REVISAO.map((opcao) => (
                  <option key={opcao.valor} value={opcao.valor}>
                    {opcao.rotulo}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filtro-ignorada-transacao">Filtrar por cálculos</Label>
              <select
                id="filtro-ignorada-transacao"
                className={CLASSE_SELECT}
                value={ignorada}
                onChange={(evento) => {
                  setIgnorada(evento.target.value)
                  setPagina(1)
                }}
              >
                {OPCOES_IGNORADA.map((opcao) => (
                  <option key={opcao.valor} value={opcao.valor}>
                    {opcao.rotulo}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <output data-testid="transacoes-total" aria-live="polite" className="text-sm">
            {total === null ? 'Carregando…' : descreverTotal(total)}
          </output>
        </div>

        {renderizarLista()}
      </section>
    </div>
  )
}
