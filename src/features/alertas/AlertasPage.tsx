import { useState } from 'react'
import { AlertTriangleIcon, BellRingIcon, CheckCircle2Icon } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { StatusBadge } from '@/components/StatusBadge'
import type { AlertaFiltro } from '@/lib/api/query-keys'
import { formatCompetencia } from '@/lib/competencia'
import { formatarDataHora } from '@/lib/formatos'
import { isApiError, problemDetailText } from '@/lib/problem-details'
import type { TipoAlerta } from '@/features/alertas/api'
import { useAlertas, useGerarAlertas, useResolverAlerta } from '@/features/alertas/queries'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

const OPCOES_SITUACAO = [
  { valor: '', rotulo: 'Todos' },
  { valor: 'aberto', rotulo: 'Abertos' },
  { valor: 'resolvido', rotulo: 'Resolvidos' },
] as const

/**
 * Rótulos de `TipoAlerta`.
 *
 * A feature do consultor tem o próprio mapa: features não importam outras
 * features (`docs/08-frontend.md` §6, regra 1), então o vocabulário é repetido
 * localmente de propósito.
 */
const ROTULO_ALERTA: Record<TipoAlerta, string> = {
  DocumentoAusente: 'Documento ausente',
  DivergenciaFatura: 'Divergência de fatura',
  PacingAcelerado: 'Pacing acelerado',
  ParcelaNaoEncontrada: 'Parcela não encontrada',
  LancamentoNaoLocalizado: 'Lançamento não localizado',
  ReservaRisco: 'Reserva em risco',
  OrcamentoEstourado: 'Orçamento estourado',
}

function descreverTotal(total: number): string {
  return total === 1 ? '1 alerta' : `${total} alertas`
}

interface AlertasPageProps {
  readonly competencia: string | null
}

/**
 * Alertas gerados pelo motor determinístico (`docs/08-frontend.md` §7).
 *
 * A tela apenas lista o que a API devolveu, permite resolver um alerta e pedir
 * uma nova geração. Nenhum alerta é criado, deduplicado ou classificado no
 * navegador (§9, regra 8).
 */
export function AlertasPage({ competencia }: AlertasPageProps) {
  const [situacao, setSituacao] = useState('')
  const [mensagem, setMensagem] = useState<string | null>(null)

  const filtro: AlertaFiltro = {
    ...(competencia === null ? {} : { competencia }),
    ...(situacao === '' ? {} : { situacao }),
  }

  const lista = useAlertas(filtro)
  const resolver = useResolverAlerta()
  const gerar = useGerarAlertas()

  const itens = lista.data?.itens ?? []
  const total = lista.data === undefined ? null : Number(lista.data.total)

  function resolverItem(id: string) {
    setMensagem(null)
    resolver.mutate(id, { onSuccess: () => setMensagem('Alerta resolvido.') })
  }

  function gerarAgora() {
    setMensagem(null)
    gerar.mutate(undefined, {
      onSuccess: (resultado) => {
        setMensagem(
          `Geração concluída: ${Number(resultado.gerados)} gerados e ${Number(resultado.ignorados)} ignorados.`,
        )
      },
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
          titulo="Nenhum alerta encontrado"
          descricao="Ajuste a situação ou peça uma nova geração para a competência selecionada."
        />
      )
    }

    return (
      <div className="overflow-x-auto" data-testid="alertas-lista">
        <Table>
          <caption className="sr-only">Alertas da competência</caption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Tipo</TableHead>
              <TableHead scope="col">Severidade</TableHead>
              <TableHead scope="col">Mensagem</TableHead>
              <TableHead scope="col">Competência</TableHead>
              <TableHead scope="col">Criado em</TableHead>
              <TableHead scope="col">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {itens.map((alerta) => (
              <TableRow key={alerta.id} data-testid="alerta-linha">
                <TableCell className="font-medium">{ROTULO_ALERTA[alerta.tipo]}</TableCell>
                <TableCell>
                  <StatusBadge status={alerta.severidade} />
                </TableCell>
                <TableCell className="max-w-md whitespace-normal text-sm">{alerta.mensagem}</TableCell>
                <TableCell className="tabular-nums">{formatCompetencia(alerta.competencia)}</TableCell>
                <TableCell className="tabular-nums">{formatarDataHora(alerta.criadoEm)}</TableCell>
                <TableCell>
                  {alerta.resolvido ? (
                    <span className="text-xs text-muted-foreground">
                      {alerta.resolvidoEm === null
                        ? 'Resolvido'
                        : `Resolvido em ${formatarDataHora(alerta.resolvidoEm)}`}
                    </span>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={resolver.isPending}
                      onClick={() => resolverItem(alerta.id)}
                    >
                      <CheckCircle2Icon aria-hidden="true" />
                      Resolver
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  const competenciaExibida =
    competencia === null ? 'todas as competências' : formatCompetencia(competencia)

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Alertas</h1>
        <p className="text-sm text-muted-foreground">
          Alertas de {competenciaExibida}: documento ausente, divergência de fatura, pacing,
          parcelas, lançamentos, reserva e orçamento.
        </p>
      </header>

      {mensagem ? (
        <Alert>
          <CheckCircle2Icon aria-hidden="true" />
          <AlertTitle>Ação concluída</AlertTitle>
          <AlertDescription>{mensagem}</AlertDescription>
        </Alert>
      ) : null}

      {resolver.isError || gerar.isError ? (
        <Alert variant="destructive" data-testid="alertas-erro">
          <AlertTriangleIcon aria-hidden="true" />
          <AlertTitle>Não foi possível concluir a ação</AlertTitle>
          <AlertDescription>
            {isApiError(resolver.error)
              ? problemDetailText(resolver.error)
              : isApiError(gerar.error)
                ? problemDetailText(gerar.error)
                : 'Tente novamente.'}
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="filtro-situacao-alerta">Situação</Label>
            <select
              id="filtro-situacao-alerta"
              className={CLASSE_SELECT}
              value={situacao}
              onChange={(evento) => setSituacao(evento.target.value)}
            >
              {OPCOES_SITUACAO.map((opcao) => (
                <option key={opcao.valor} value={opcao.valor}>
                  {opcao.rotulo}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <output data-testid="alertas-total" aria-live="polite" className="text-sm">
              {total === null ? 'Carregando…' : descreverTotal(total)}
            </output>
            <Button type="button" onClick={gerarAgora} disabled={gerar.isPending}>
              <BellRingIcon aria-hidden="true" />
              {gerar.isPending ? 'Gerando…' : 'Gerar alertas'}
            </Button>
          </div>
        </div>

        {renderizarLista()}
      </section>
    </div>
  )
}
