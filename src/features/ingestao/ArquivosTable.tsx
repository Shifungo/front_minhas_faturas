import { AlertCircleIcon, FilesIcon, RefreshCwIcon } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { StatusBadge } from '@/components/StatusBadge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  paginaTemProcessamento,
  useArquivos,
  useReprocessarArquivo,
} from '@/features/ingestao/queries'
import { formatarDataHora, formatarTamanho } from '@/lib/formatos'
import { isApiError, problemDetailText } from '@/lib/problem-details'

interface ArquivosTableProps {
  /** Competência `AAAA-MM` ativa, usada na invalidação de cache. */
  readonly competencia: string | null
}

/**
 * Histórico de arquivos enviados, com acompanhamento do processamento.
 *
 * Enquanto existir arquivo em `Pendente` ou `Processando`, a consulta se
 * repete a cada 3 s (`docs/08-frontend.md` §5.4); ao terminar, a cobertura é
 * invalidada uma única vez. A tela nunca infere o resultado do processamento —
 * só exibe o status devolvido pela API.
 */
export function ArquivosTable({ competencia }: ArquivosTableProps) {
  const [pagina, setPagina] = useState(1)
  const consulta = useArquivos(pagina, competencia)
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
          titulo="Nenhum arquivo enviado"
          descricao="Envie a primeira fatura ou extrato para começar o acompanhamento."
          icone={<FilesIcon className="size-8" />}
        />
      )
    }

    return (
      <div className="space-y-3">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Arquivo</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Tamanho</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Atualizado</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {arquivos.map((arquivo) => {
              const reprocessandoEsteArquivo =
                reprocessar.isPending && reprocessar.variables === arquivo.id

              return (
                <TableRow key={arquivo.id}>
                  <TableCell className="max-w-64 truncate" title={arquivo.nomeOriginal}>
                    {arquivo.nomeOriginal}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {arquivo.mimeType ?? '—'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatarTamanho(arquivo.tamanhoBytes)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={arquivo.status} />
                    {arquivo.erroMensagem !== null ? (
                      <p className="mt-1 max-w-56 text-xs whitespace-normal text-destructive">
                        {arquivo.erroMensagem}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatarDataHora(arquivo.atualizadoEm)}
                  </TableCell>
                  <TableCell className="text-right">
                    {arquivo.status === 'Falha' ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={reprocessar.isPending}
                        onClick={() => reprocessar.mutate(arquivo.id)}
                      >
                        <RefreshCwIcon aria-hidden="true" />
                        {reprocessandoEsteArquivo ? 'Enviando…' : 'Reprocessar'}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>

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
        <CardTitle className="text-base">Arquivos enviados</CardTitle>
        <CardDescription>
          Estados vindos da API. Quando nada está pendente, o acompanhamento automático para.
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
      </CardContent>
    </Card>
  )
}
