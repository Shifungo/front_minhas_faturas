import { AlertCircleIcon, CheckCircle2Icon } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { RequisicaoCorrecaoRevisao, TransacaoEmRevisao } from '@/features/revisao/api'
import { ItemRevisaoCard } from '@/features/revisao/ItemRevisaoCard'
import {
  useAplicarRetroativo,
  useAprovarRevisao,
  useCategoriasDoCatalogo,
  useCorrigirRevisao,
  useFilaRevisao,
} from '@/features/revisao/queries'
import { formatCompetencia } from '@/lib/competencia'
import { isApiError, problemDetailText } from '@/lib/problem-details'

interface RevisaoPageProps {
  /** Competência `AAAA-MM` ativa, ou `null` para a API decidir. */
  readonly competencia: string | null
  /** Quando `true`, oculta o cabeçalho principal (uso embutido em abas). */
  readonly embutida?: boolean
}

/** Correção que criou regra manual e pode ser reaplicada em meses anteriores. */
interface CorrecaoParaRetroativo {
  readonly transacaoId: string
  readonly competencia: string
  readonly nomeCategoria: string | null
}

function descreverQuantidade(total: number): string {
  return total === 1 ? '1 lançamento pendente' : `${total} lançamentos pendentes`
}

function descreverReclassificadas(total: number): string {
  return total === 1
    ? '1 transação reclassificada.'
    : `${total} transações reclassificadas.`
}

/**
 * Fila de revisão da competência (`GET /api/revisao`).
 *
 * A página guarda as mutações e os avisos: aprovar ou corrigir tira o item da
 * fila e desmonta o card, então a confirmação precisa viver acima dele. Nenhum
 * total ou categoria é deduzido aqui — tudo vem das respostas da API
 * (`docs/08-frontend.md` §5.2 e §6, regra 5).
 */
export function RevisaoPage({ competencia, embutida = false }: RevisaoPageProps) {
  const consulta = useFilaRevisao(competencia)
  const catalogo = useCategoriasDoCatalogo()
  const aprovar = useAprovarRevisao(competencia)
  const corrigir = useCorrigirRevisao(competencia)
  const retroativo = useAplicarRetroativo(competencia)

  const [mensagem, setMensagem] = useState<string | null>(null)
  const [correcaoConcluida, setCorrecaoConcluida] = useState<CorrecaoParaRetroativo | null>(null)
  const [dialogoRetroativoAberto, setDialogoRetroativoAberto] = useState(false)
  const [competenciaInicial, setCompetenciaInicial] = useState('')

  const competenciaExibida =
    competencia === null ? 'automática (decidida pela API)' : formatCompetencia(competencia)

  const itens = consulta.data?.itens ?? []
  const total = consulta.data === undefined ? null : Number(consulta.data.total)
  const categorias = catalogo.data ?? []
  const erroMutacao = aprovar.isError
    ? aprovar.error
    : corrigir.isError
      ? corrigir.error
      : retroativo.isError
        ? retroativo.error
        : null

  function limparAvisos() {
    setMensagem(null)
    setCorrecaoConcluida(null)
  }

  function aprovarItem(item: TransacaoEmRevisao) {
    limparAvisos()

    aprovar.mutate(item.id, {
      onSuccess: (resposta) => {
        setMensagem(
          `Transação aprovada em ${resposta.nomeCategoria ?? 'categoria sugerida'}.`,
        )
      },
    })
  }

  function corrigirItem(item: TransacaoEmRevisao, requisicao: RequisicaoCorrecaoRevisao) {
    limparAvisos()

    corrigir.mutate(
      { transacaoId: item.id, requisicao },
      {
        onSuccess: (resposta) => {
          setMensagem(
            `Transação corrigida para ${resposta.nomeCategoria ?? 'nova categoria'}.`,
          )

          if (resposta.regraCriada) {
            setCorrecaoConcluida({
              transacaoId: resposta.transacaoId,
              competencia: item.competencia,
              nomeCategoria: resposta.nomeCategoria,
            })
          }
        },
      },
    )
  }

  function abrirRetroativo() {
    if (correcaoConcluida === null) {
      return
    }

    setCompetenciaInicial(correcaoConcluida.competencia)
    setDialogoRetroativoAberto(true)
  }

  function fecharRetroativo() {
    setDialogoRetroativoAberto(false)
  }

  function aplicarRetroativoConcluido() {
    if (correcaoConcluida === null) {
      return
    }

    const inicial = competenciaInicial.trim()

    retroativo.mutate(
      {
        transacaoId: correcaoConcluida.transacaoId,
        requisicao: inicial === '' ? null : { competenciaInicial: inicial },
      },
      {
        onSuccess: (resposta) => {
          setMensagem(descreverReclassificadas(Number(resposta.transacoesReclassificadas)))
          setCorrecaoConcluida(null)
          fecharRetroativo()
        },
      },
    )
  }

  function renderizarFila() {
    if (consulta.isPending) {
      return <Skeleton className="h-40 w-full" />
    }

    if (consulta.isError) {
      return (
        <ErrorState
          titulo="Não foi possível carregar a fila de revisão"
          erro={consulta.error}
          aoTentarNovamente={() => void consulta.refetch()}
        />
      )
    }

    if (itens.length === 0) {
      return (
        <EmptyState
          titulo="Fila de revisão vazia"
          descricao="Nenhum lançamento aguardando revisão nesta competência. Envie documentos em Ingestão para alimentar a fila."
          icone={<CheckCircle2Icon className="size-8" />}
        />
      )
    }

    return (
      <ul className="space-y-3">
        {itens.map((item) => (
          <li key={item.id}>
            <ItemRevisaoCard
              item={item}
              categorias={categorias}
              aprovando={aprovar.isPending && aprovar.variables === item.id}
              corrigindo={corrigir.isPending && corrigir.variables?.transacaoId === item.id}
              aoAprovar={() => aprovarItem(item)}
              aoCorrigir={(requisicao) => corrigirItem(item, requisicao)}
            />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <section className="space-y-6">
      {embutida ? null : (
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Revisão</h1>
          <p className="text-sm text-muted-foreground">
            Lançamentos extraídos em {competenciaExibida} que precisam de decisão. Aprovar mantém a
            categoria sugerida; corrigir cria uma regra manual para o estabelecimento.
          </p>
        </header>
      )}

      {mensagem === null ? null : (
        <Alert>
          <CheckCircle2Icon aria-hidden="true" />
          <AlertTitle>Ação concluída</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>{mensagem}</p>
            {correcaoConcluida === null ? null : (
              <Button type="button" size="sm" variant="outline" onClick={abrirRetroativo}>
                Aplicar retroativamente
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {erroMutacao === null ? null : (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertTitle>Não foi possível concluir a ação</AlertTitle>
          <AlertDescription>
            <p>{isApiError(erroMutacao) ? problemDetailText(erroMutacao) : 'Tente novamente.'}</p>
          </AlertDescription>
        </Alert>
      )}

      {catalogo.isError ? (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertTitle>Não foi possível carregar as categorias</AlertTitle>
          <AlertDescription>
            <p>A correção fica indisponível até o catálogo responder.</p>
          </AlertDescription>
        </Alert>
      ) : null}

      {total === null ? null : (
        <output data-testid="revisao-total" aria-live="polite" className="block text-sm">
          {descreverQuantidade(total)}
        </output>
      )}

      {renderizarFila()}

      <Dialog
        open={dialogoRetroativoAberto}
        onOpenChange={(aberto) => {
          if (!aberto) {
            fecharRetroativo()
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aplicar regra retroativamente</DialogTitle>
            <DialogDescription>
              {correcaoConcluida === null
                ? 'Reaplique a regra manual nas competências anteriores.'
                : `Reaplique a regra de ${correcaoConcluida.nomeCategoria ?? 'categoria corrigida'} nas competências anteriores. Deixe vazio para a API escolher o início.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="retroativo-competencia">Competência inicial (opcional)</Label>
            <Input
              id="retroativo-competencia"
              type="month"
              value={competenciaInicial}
              onChange={(evento) => setCompetenciaInicial(evento.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={fecharRetroativo}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={aplicarRetroativoConcluido}
              disabled={retroativo.isPending}
            >
              {retroativo.isPending ? 'Aplicando…' : 'Aplicar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
