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
import { LancamentoForm } from '@/features/lancamentos/LancamentoForm'
import { LancamentosTable } from '@/features/lancamentos/LancamentosTable'
import {
  useCatalogoDoLancamento,
  useCriarLancamento,
  useDescartarLancamento,
  useEditarLancamento,
  useLancamentos,
} from '@/features/lancamentos/queries'
import type {
  LancamentoTemporarioResposta,
  RequisicaoEdicaoLancamento,
  RequisicaoLancamento,
} from '@/features/lancamentos/api'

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

/** Descreve o resultado da criação usando o status que a API devolveu. */
function descreverCriacao(lancamento: LancamentoTemporarioResposta): string {
  switch (lancamento.status) {
    case 'Conciliado':
      return 'Lançamento registrado e conciliado automaticamente.'
    case 'Sugerido':
      return 'Lançamento registrado. Há uma sugestão de conciliação aguardando confirmação.'
    case 'NaoLocalizado':
      return 'Lançamento registrado e marcado como não localizado.'
    case 'Descartado':
      return 'Lançamento registrado já descartado.'
    default:
      return 'Lançamento registrado e pendente de conciliação.'
  }
}

function descreverTotal(total: number): string {
  return total === 1 ? '1 lançamento' : `${total} lançamentos`
}

interface LancamentosPageProps {
  readonly competencia: string | null
  readonly embutida?: boolean
}

/**
 * Log rápido diário (`docs/08-frontend.md` §7).
 *
 * Formulário, filtro por status e tabela com edição e descarte. Toda decisão
 * (categoria, competência, pareamento) vem da API; a tela apenas apresenta o
 * status devolvido e invalida os caches afetados.
 */
export function LancamentosPage({ competencia, embutida = false }: LancamentosPageProps) {
  const [status, setStatus] = useState('')
  const [mensagem, setMensagem] = useState<string | null>(null)

  const filtro: LancamentoFiltro = {
    ...(competencia === null ? {} : { competencia }),
    ...(status === '' ? {} : { status }),
  }

  const lista = useLancamentos(filtro)
  const catalogo = useCatalogoDoLancamento()
  const criar = useCriarLancamento()
  const editar = useEditarLancamento()
  const descartar = useDescartarLancamento()

  const contas = catalogo.data?.contas ?? []
  const categorias = catalogo.data?.categorias ?? []
  const titulares = catalogo.data?.titulares ?? []
  const itens = lista.data?.itens ?? []
  const total = lista.data === undefined ? null : Number(lista.data.total)

  const erroMutacao = criar.isError
    ? criar.error
    : editar.isError
      ? editar.error
      : descartar.isError
        ? descartar.error
        : null

  function enviarLancamento(requisicao: RequisicaoLancamento) {
    setMensagem(null)
    criar.mutate(requisicao, {
      onSuccess: (lancamento) => setMensagem(descreverCriacao(lancamento)),
    })
  }

  function editarLancamento(id: string, requisicao: RequisicaoEdicaoLancamento) {
    setMensagem(null)
    editar.mutate(
      { id, requisicao },
      { onSuccess: () => setMensagem('Lançamento atualizado.') },
    )
  }

  function descartarLancamento(id: string) {
    setMensagem(null)
    descartar.mutate(id, {
      onSuccess: () =>
        setMensagem('Lançamento descartado. A transação do documento permanece intacta.'),
    })
  }

  function renderizarLista() {
    if (lista.isPending || catalogo.isPending) {
      return <Skeleton className="h-32 w-full" />
    }

    if (lista.isError) {
      return <ErrorState erro={lista.error} aoTentarNovamente={() => void lista.refetch()} />
    }

    if (itens.length === 0) {
      return (
        <EmptyState
          titulo="Nenhum lançamento nesta competência"
          descricao="Registre um lançamento acima ou ajuste o filtro de status."
        />
      )
    }

    return (
      <LancamentosTable
        itens={itens}
        categorias={categorias}
        editandoId={editar.isPending ? (editar.variables?.id ?? null) : null}
        descartandoId={descartar.isPending ? (descartar.variables ?? null) : null}
        aoEditar={editarLancamento}
        aoDescartar={descartarLancamento}
      />
    )
  }

  const competenciaExibida =
    competencia === null ? 'todas as competências' : formatCompetencia(competencia)

  return (
    <div className="space-y-6">
      {embutida ? null : (
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold">Lançamentos</h1>
          <p className="text-sm text-muted-foreground">
            Log rápido de {competenciaExibida}: registre o dia a dia, acompanhe o status da
            conciliação e ajuste o que ainda está pendente.
          </p>
        </header>
      )}

      {mensagem ? (
        <Alert>
          <CheckCircle2Icon aria-hidden="true" />
          <AlertTitle>Ação concluída</AlertTitle>
          <AlertDescription>{mensagem}</AlertDescription>
        </Alert>
      ) : null}

      {erroMutacao ? (
        <Alert variant="destructive">
          <AlertTriangleIcon aria-hidden="true" />
          <AlertTitle>Não foi possível concluir a ação</AlertTitle>
          <AlertDescription>
            {isApiError(erroMutacao) ? problemDetailText(erroMutacao) : 'Tente novamente.'}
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

      <LancamentoForm
        key={contas.length > 0 ? 'catalogo-pronto' : 'catalogo-vazio'}
        contas={contas}
        categorias={categorias}
        titulares={titulares}
        competencia={competencia}
        enviando={criar.isPending}
        aoEnviar={enviarLancamento}
      />

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="filtro-status">Filtrar por status</Label>
            <select
              id="filtro-status"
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
          <output data-testid="lancamentos-total" aria-live="polite" className="text-sm">
            {total === null ? 'Carregando…' : descreverTotal(total)}
          </output>
        </div>

        {renderizarLista()}
      </section>
    </div>
  )
}
