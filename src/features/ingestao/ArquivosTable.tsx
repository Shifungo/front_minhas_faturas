import { AlertCircleIcon, FilesIcon, RefreshCwIcon } from 'lucide-react'
import { useState } from 'react'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { StatusBadge } from '@/components/StatusBadge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import type { ArquivoResumido } from '@/features/ingestao/api'
import {
  paginaTemProcessamento,
  useArquivos,
  useReprocessarArquivo,
} from '@/features/ingestao/queries'
import { formatCompetencia } from '@/lib/competencia'
import { formatarDataHora, formatarTamanho } from '@/lib/formatos'
import { isApiError, problemDetailText } from '@/lib/problem-details'

interface ContextoColunasArquivos {
  readonly reprocessando: boolean
  readonly reprocessandoId: string | null
  readonly aoReprocessar: (arquivo: ArquivoResumido) => void
}

function criarColunasArquivos(
  ctx: ContextoColunasArquivos,
): readonly ColunaDataTable<ArquivoResumido>[] {
  return [
    {
      id: 'arquivo',
      cabecalho: 'Arquivo',
      ordenarPor: (arquivo) => arquivo.nomeOriginal,
      classeCelula: 'max-w-64 truncate',
      celula: (arquivo) => <span title={arquivo.nomeOriginal}>{arquivo.nomeOriginal}</span>,
    },
    {
      id: 'tipo',
      cabecalho: 'Tipo',
      ordenarPor: (arquivo) => arquivo.mimeType,
      classeCelula: 'text-muted-foreground',
      celula: (arquivo) => arquivo.mimeType ?? '—',
    },
    {
      id: 'tamanho',
      cabecalho: 'Tamanho',
      ordenarPor: (arquivo) => Number(arquivo.tamanhoBytes),
      classeCelula: 'text-muted-foreground',
      celula: (arquivo) => formatarTamanho(arquivo.tamanhoBytes),
    },
    {
      id: 'status',
      cabecalho: 'Status',
      ordenarPor: (arquivo) => arquivo.status,
      celula: (arquivo) => (
        <>
          <StatusBadge status={arquivo.status} />
          {arquivo.erroMensagem !== null ? (
            <p className="mt-1 max-w-56 text-xs whitespace-normal text-destructive">
              {arquivo.erroMensagem}
            </p>
          ) : null}
        </>
      ),
    },
    {
      id: 'atualizado',
      cabecalho: 'Atualizado',
      ordenarPor: (arquivo) => arquivo.atualizadoEm,
      classeCelula: 'text-muted-foreground',
      celula: (arquivo) => formatarDataHora(arquivo.atualizadoEm),
    },
    {
      id: 'acoes',
      cabecalho: 'Ações',
      alinhamento: 'right',
      celula: (arquivo) => {
        const reprocessandoEsteArquivo = ctx.reprocessando && ctx.reprocessandoId === arquivo.id
        const podeReprocessar = arquivo.status === 'Falha' || arquivo.status === 'Processado'

        return podeReprocessar ? (
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={ctx.reprocessando}
            onClick={() => ctx.aoReprocessar(arquivo)}
          >
            <RefreshCwIcon aria-hidden="true" />
            {reprocessandoEsteArquivo ? 'Enviando…' : 'Reprocessar'}
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )
      },
    },
  ]
}

interface ArquivosTableProps {
  /** Competência `AAAA-MM` ativa, usada na invalidação de cache (e no filtro quando `filtrarPorCompetencia` é `true`). */
  readonly competencia: string | null
  /** Quando `true`, lista somente as importações vinculadas à competência ativa. */
  readonly filtrarPorCompetencia?: boolean
}

/**
 * Histórico de arquivos enviados, com acompanhamento do processamento.
 *
 * Enquanto existir arquivo em `Pendente` ou `Processando`, a consulta se
 * repete a cada 3 s (`docs/08-frontend.md` §5.4); ao terminar, a cobertura é
 * invalidada uma única vez. Arquivos em `Falha` podem ser reenviados direto
 * para a fila; arquivos em `Processado` abrem diálogo de confirmação para
 * substituição atômica explícita (`substituirDocumento: true`, Fase 8B).
 */
export function ArquivosTable({
  competencia,
  filtrarPorCompetencia = false,
}: ArquivosTableProps) {
  const [pagina, setPagina] = useState(1)
  const [arquivoParaSubstituir, setArquivoParaSubstituir] = useState<ArquivoResumido | null>(null)
  const consulta = useArquivos(pagina, competencia, filtrarPorCompetencia)
  const reprocessar = useReprocessarArquivo(competencia)

  const arquivos = consulta.data?.itens ?? []
  const totalPaginas =
    consulta.data === undefined
      ? 1
      : Math.max(
          1,
          Math.ceil(Number(consulta.data.total) / Number(consulta.data.tamanhoPagina)),
        )
  const emProcessamento = paginaTemProcessamento(consulta.data)

  function confirmarSubstituicao() {
    if (arquivoParaSubstituir === null) {
      return
    }

    const alvo = arquivoParaSubstituir
    setArquivoParaSubstituir(null)
    reprocessar.mutate({ id: alvo.id, substituirDocumento: true })
  }

  function renderizarConteudo() {
    if (consulta.isPending) {
      return <p className="text-sm text-muted-foreground">Carregando arquivos…</p>
    }

    if (consulta.isError) {
      if (isApiError(consulta.error) && consulta.error.status === 404) {
        return (
          <EmptyState
            titulo="Nenhum arquivo enviado"
            descricao="Envie a primeira fatura ou extrato para começar o acompanhamento."
            icone={<FilesIcon className="size-8" />}
          />
        )
      }

      return (
        <ErrorState
          titulo="Não foi possível carregar os arquivos"
          erro={consulta.error}
          aoTentarNovamente={() => void consulta.refetch()}
        />
      )
    }

    if (arquivos.length === 0) {
      return (
        <EmptyState
          titulo={filtrarPorCompetencia ? 'Nenhuma importação neste mês' : 'Nenhum arquivo enviado'}
          descricao={
            filtrarPorCompetencia
              ? 'Envie faturas ou extratos na tela de Ingestão para acompanhar as importações deste mês.'
              : 'Envie a primeira fatura ou extrato para começar o acompanhamento.'
          }
          icone={<FilesIcon className="size-8" />}
        />
      )
    }

    const colunas = criarColunasArquivos({
      reprocessando: reprocessar.isPending,
      reprocessandoId: reprocessar.variables?.id ?? null,
      aoReprocessar: (arquivo) => {
        if (arquivo.status === 'Processado') {
          setArquivoParaSubstituir(arquivo)
        } else {
          reprocessar.mutate({ id: arquivo.id, substituirDocumento: false })
        }
      },
    })

    return (
      <div className="space-y-3">
        <DataTable dados={arquivos} colunas={colunas} chaveLinha={(arquivo) => arquivo.id} />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            Página {consulta.data?.pagina ?? pagina} de {totalPaginas}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagina <= 1 || consulta.isFetching}
              onClick={() => setPagina((atual) => Math.max(1, atual - 1))}
            >
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagina >= totalPaginas || consulta.isFetching}
              onClick={() => setPagina((atual) => atual + 1)}
            >
              Próxima
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {filtrarPorCompetencia ? 'Importações do mês' : 'Arquivos enviados'}
        </CardTitle>
        <CardDescription>
          {filtrarPorCompetencia
            ? competencia === null
              ? 'Mostrando arquivos enviados. Escolha uma competência para filtrar por mês.'
              : `Importações vinculadas a ${formatCompetencia(competencia)}. Estados vindos da API.`
            : 'Estados vindos da API. Quando nada está pendente, o acompanhamento automático para.'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {emProcessamento ? (
          <output className="block text-sm text-muted-foreground" aria-live="polite">
            Processando… a lista é atualizada a cada 3 segundos.
          </output>
        ) : null}

        {reprocessar.isError ? (
          <Alert variant="destructive">
            <AlertCircleIcon aria-hidden="true" />
            <AlertTitle>Não foi possível reprocessar o arquivo</AlertTitle>
            <AlertDescription>
              <p>
                {isApiError(reprocessar.error)
                  ? problemDetailText(reprocessar.error)
                  : 'Tente novamente.'}
              </p>
            </AlertDescription>
          </Alert>
        ) : null}

        {renderizarConteudo()}

        <Dialog
          open={arquivoParaSubstituir !== null}
          onOpenChange={(aberto) => {
            if (!aberto) {
              setArquivoParaSubstituir(null)
            }
          }}
        >
          <DialogContent data-testid="reprocessar-confirmacao">
            <DialogHeader>
              <DialogTitle>Reprocessar arquivo e substituir documento?</DialogTitle>
              <DialogDescription>
                {arquivoParaSubstituir?.nomeOriginal ?? ''}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                O arquivo será extraído novamente. Enquanto a extração roda, o documento atual
                permanece intacto — se houver falha na IA, nenhum dado é perdido.
              </p>
              <p>
                Após a extração bem-sucedida, as transações do documento serão substituídas
                atomicamente, alertas antigos de divergência serão resolvidos e suas regras
                manuais de categoria serão reaplicadas automaticamente.
              </p>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setArquivoParaSubstituir(null)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={confirmarSubstituicao}
                disabled={reprocessar.isPending}
              >
                Confirmar reprocessamento
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
