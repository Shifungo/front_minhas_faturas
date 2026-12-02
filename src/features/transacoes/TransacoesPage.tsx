import { useState } from 'react'
import { AlertTriangleIcon, CheckCircle2Icon } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import type { LancamentoFiltro } from '@/lib/api/query-keys'
import { formatCompetencia } from '@/lib/competencia'
import { isApiError, problemDetailText } from '@/lib/problem-details'
import { TransacoesTable } from '@/features/transacoes/TransacoesTable'
import type { RequisicaoEdicaoTransacao } from '@/features/transacoes/api'
import {
  useCatalogoDasTransacoes,
  useEditarTransacao,
  useTransacoes,
} from '@/features/transacoes/queries'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

const OPCOES_STATUS = [
  { valor: '', rotulo: 'Todos' },
  { valor: 'Pendente', rotulo: 'Pendente' },
  { valor: 'Sugerido', rotulo: 'Sugerido' },
  { valor: 'Conciliado', rotulo: 'Conciliado' },
  { valor: 'Descartado', rotulo: 'Descartado' },
  { valor: 'NaoLocalizado', rotulo: 'Não localizado' },
] as const

function descreverTotal(total: number): string {
  return total === 1 ? '1 transação' : `${total} transações`
}

interface TransacoesPageProps {
  readonly competencia: string | null
}

/**
 * Visão consolidada da competência (`docs/08-frontend.md` §7).
 *
 * Tabela com detalhe por transação e edição de categoria/estabelecimento. A
 * página não calcula totais: o número exibido é `total` devolvido pela API.
 */
export function TransacoesPage({ competencia }: TransacoesPageProps) {
  const [status, setStatus] = useState('')
  const [mensagem, setMensagem] = useState<string | null>(null)

  const filtro: LancamentoFiltro = {
    ...(competencia === null ? {} : { competencia }),
    ...(status === '' ? {} : { status }),
  }

  const lista = useTransacoes(filtro)
  const catalogo = useCatalogoDasTransacoes()
  const editar = useEditarTransacao()

  const categorias = catalogo.data?.categorias ?? []
  const itens = lista.data?.itens ?? []
  const total = lista.data === undefined ? null : Number(lista.data.total)

  function salvar(id: string, requisicao: RequisicaoEdicaoTransacao) {
    setMensagem(null)
    editar.mutate(
      { id, requisicao },
      { onSuccess: () => setMensagem('Transação atualizada.') },
    )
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
          descricao="Ajuste o filtro de status ou envie um documento pela ingestão."
        />
      )
    }

    return (
      <TransacoesTable
        itens={itens}
        categorias={categorias}
        editandoId={editar.isPending ? (editar.variables?.id ?? null) : null}
        aoEditar={salvar}
      />
    )
  }

  const competenciaExibida =
    competencia === null ? 'todas as competências' : formatCompetencia(competencia)

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Transações</h1>
        <p className="text-sm text-muted-foreground">
          Visão consolidada de {competenciaExibida}: detalhe da transação, documento de origem e
          ajuste de categoria e estabelecimento.
        </p>
      </header>

      {mensagem ? (
        <Alert>
          <CheckCircle2Icon aria-hidden="true" />
          <AlertTitle>Ação concluída</AlertTitle>
          <AlertDescription>{mensagem}</AlertDescription>
        </Alert>
      ) : null}

      {editar.isError ? (
        <Alert variant="destructive" data-testid="transacoes-erro">
          <AlertTriangleIcon aria-hidden="true" />
          <AlertTitle>Não foi possível salvar a transação</AlertTitle>
          <AlertDescription>
            {isApiError(editar.error) ? problemDetailText(editar.error) : 'Tente novamente.'}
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
          <div className="space-y-1.5">
            <Label htmlFor="filtro-status-transacao">Filtrar por status</Label>
            <select
              id="filtro-status-transacao"
              className={CLASSE_SELECT}
              value={status}
              onChange={(evento) => setStatus(evento.target.value)}
            >
              {OPCOES_STATUS.map((opcao) => (
                <option key={opcao.valor} value={opcao.valor}>
                  {opcao.rotulo}
                </option>
              ))}
            </select>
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
