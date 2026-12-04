import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckCircle2Icon,
  DownloadIcon,
  FileTextIcon,
  ListFilterIcon,
  PencilIcon,
  Trash2Icon,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { MoneyText } from '@/components/MoneyText'
import { StatusBadge } from '@/components/StatusBadge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  baixarArquivoOriginal,
  TAMANHO_PAGINA_ARQUIVOS,
  type DocumentoResumido,
} from '@/features/ingestao/api'
import {
  useContasUpload,
  useDocumentos,
  useEditarDocumento,
  useRemoverDocumento,
} from '@/features/ingestao/queries'
import { formatCompetencia } from '@/lib/competencia'
import { isApiError, problemDetailText } from '@/lib/problem-details'

const CLASSE_SELECT =
  'h-9 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

function filtrarContasCompativeis<T extends { readonly tipo: string }>(
  contas: readonly T[],
  tipoDocumento: DocumentoResumido['tipo'],
): T[] {
  return tipoDocumento === 'Fatura'
    ? contas.filter((conta) => conta.tipo === 'CartaoCredito')
    : contas.filter((conta) => conta.tipo !== 'CartaoCredito')
}

interface ContextoColunasDocumentos {
  readonly aoVerTransacoes?: (documento: DocumentoResumido) => void
  readonly baixandoArquivoId: string | null
  readonly removendo: boolean
  readonly aoBaixarOriginal: (arquivoId: string, nomeOriginal?: string | null) => void
  readonly aoEditar: (documento: DocumentoResumido) => void
  readonly aoSolicitarExclusao: (documento: DocumentoResumido) => void
}

function criarColunasDocumentos(
  ctx: ContextoColunasDocumentos,
): readonly ColunaDataTable<DocumentoResumido>[] {
  return [
    {
      id: 'conta',
      cabecalho: 'Conta e arquivo',
      ordenarPor: (doc) => doc.contaNome,
      celula: (doc) => (
        <div className="space-y-0.5">
          <p className="font-medium">{doc.contaNome}</p>
          {doc.arquivoNomeOriginal ? (
            <p
              className="max-w-56 truncate text-xs text-muted-foreground"
              title={doc.arquivoNomeOriginal}
            >
              {doc.arquivoNomeOriginal}
            </p>
          ) : null}
          {doc.contaIncompativel ? (
            <p
              className="flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400"
              data-testid={`documento-conta-incompativel-${doc.id}`}
            >
              <AlertTriangleIcon aria-hidden="true" className="size-3 shrink-0" />
              {doc.tipo === 'Fatura'
                ? 'Fatura em conta bancária — clique em Corrigir para vincular ao cartão'
                : 'Extrato em cartão de crédito — clique em Corrigir para vincular à conta'}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: 'competencia',
      cabecalho: 'Competência',
      ordenarPor: (doc) => doc.competencia,
      celula: (doc) => formatCompetencia(doc.competencia),
    },
    {
      id: 'tipo',
      cabecalho: 'Tipo',
      ordenarPor: (doc) => doc.tipo,
      celula: (doc) => <Badge variant="outline">{doc.tipo}</Badge>,
    },
    {
      id: 'status',
      cabecalho: 'Status',
      ordenarPor: (doc) => doc.status,
      celula: (doc) => <StatusBadge status={doc.status} />,
    },
    {
      id: 'itens',
      cabecalho: 'Itens',
      alinhamento: 'right',
      ordenarPor: (doc) => Number(doc.qtdTransacoes),
      celula: (doc) => String(doc.qtdTransacoes),
    },
    {
      id: 'somaItens',
      cabecalho: 'Soma itens',
      alinhamento: 'right',
      ordenarPor: (doc) =>
        doc.somaItensConsiderados !== undefined
          ? Number(doc.somaItensConsiderados)
          : Number(doc.somaItens),
      celula: (doc) => {
        const qtdIgnoradas = Number(doc.qtdTransacoesIgnoradas ?? 0)
        const somaExibida =
          qtdIgnoradas > 0 && doc.somaItensConsiderados !== undefined
            ? Number(doc.somaItensConsiderados)
            : Number(doc.somaItens)
        const somaIgnorados = Number(doc.somaItensIgnorados ?? 0)

        return (
          <div className="space-y-0.5">
            <MoneyText value={somaExibida} />
            {qtdIgnoradas > 0 ? (
              <p
                className="text-xs text-muted-foreground"
                data-testid={`documento-ignoradas-${doc.id}`}
              >
                {qtdIgnoradas} {qtdIgnoradas === 1 ? 'ignorada' : 'ignoradas'} ·{' '}
                <MoneyText value={somaIgnorados} />
              </p>
            ) : null}
            {doc.temDivergencia ? (
              <p
                className="flex items-center justify-end gap-1 text-xs font-medium text-destructive"
                data-testid={`documento-divergencia-${doc.id}`}
              >
                <AlertTriangleIcon aria-hidden="true" className="size-3" />
                Divergência:{' '}
                <MoneyText value={Number(doc.diferencaItens)} tone="negative" />
              </p>
            ) : null}
          </div>
        )
      },
    },
    {
      id: 'valorTotal',
      cabecalho: 'Valor total',
      alinhamento: 'right',
      ordenarPor: (doc) => Number(doc.valorTotal),
      celula: (doc) => <MoneyText value={Number(doc.valorTotal)} />,
    },
    {
      id: 'acoes',
      cabecalho: 'Ações',
      alinhamento: 'right',
      celula: (doc) => (
        <div className="flex flex-wrap justify-end gap-1">
          {ctx.aoVerTransacoes ? (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => ctx.aoVerTransacoes?.(doc)}
            >
              <ListFilterIcon aria-hidden="true" />
              Ver transações
            </Button>
          ) : null}
          {doc.arquivoId ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={ctx.baixandoArquivoId === doc.arquivoId}
              onClick={() => ctx.aoBaixarOriginal(doc.arquivoId!, doc.arquivoNomeOriginal)}
            >
              <DownloadIcon aria-hidden="true" />
              {ctx.baixandoArquivoId === doc.arquivoId ? 'Baixando…' : 'Original'}
            </Button>
          ) : null}
          <Button type="button" variant="ghost" size="xs" onClick={() => ctx.aoEditar(doc)}>
            <PencilIcon aria-hidden="true" />
            Corrigir
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={ctx.removendo}
            onClick={() => ctx.aoSolicitarExclusao(doc)}
          >
            <Trash2Icon aria-hidden="true" />
            Excluir
          </Button>
        </div>
      ),
    },
  ]
}

interface DocumentosPanelProps {
  readonly competencia: string | null
  readonly aoVerTransacoes?: (documento: DocumentoResumido) => void
}

/**
 * Gestão de documentos importados (`GET/PATCH/DELETE /api/documentos` — Fase 9.3+).
 *
 * Permite conferir faturas e extratos vinculados ao mês (conta, arquivo original,
 * competência, `valorTotal` vs. `somaItens` e divergência calculada pela API),
 * abrir suas transações, corrigir conta/competência e excluir com confirmação.
 */
export function DocumentosPanel({ competencia, aoVerTransacoes }: DocumentosPanelProps) {
  const [pagina, setPagina] = useState(1)
  const [documentoParaExcluir, setDocumentoParaExcluir] = useState<DocumentoResumido | null>(null)
  const [documentoParaEditar, setDocumentoParaEditar] = useState<DocumentoResumido | null>(null)
  const [contaDestinoId, setContaDestinoId] = useState('')
  const [competenciaDestino, setCompetenciaDestino] = useState('')
  const [mensagem, setMensagem] = useState<string | null>(null)
  const [erroDownload, setErroDownload] = useState<unknown>(null)
  const [baixandoArquivoId, setBaixandoArquivoId] = useState<string | null>(null)

  const documentos = useDocumentos(pagina, competencia)
  const contasConsulta = useContasUpload()
  const editar = useEditarDocumento()
  const remover = useRemoverDocumento(competencia)

  function abrirEdicao(doc: DocumentoResumido) {
    editar.reset()
    setMensagem(null)
    const compativeis = filtrarContasCompativeis(contas, doc.tipo)
    if (doc.contaIncompativel) {
      setContaDestinoId(compativeis.length === 1 ? compativeis[0].id : '')
    } else {
      setContaDestinoId(doc.contaId)
    }
    setCompetenciaDestino(doc.competencia)
    setDocumentoParaEditar(doc)
  }

  function salvarEdicao(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (documentoParaEditar === null) {
      return
    }

    const alterouConta = contaDestinoId !== '' && contaDestinoId !== documentoParaEditar.contaId
    const alterouCompetencia =
      competenciaDestino.trim() !== '' &&
      competenciaDestino.trim() !== documentoParaEditar.competencia

    if (!alterouConta && !alterouCompetencia) {
      setDocumentoParaEditar(null)
      return
    }

    editar.mutate(
      {
        id: documentoParaEditar.id,
        requisicao: {
          ...(alterouConta ? { contaId: contaDestinoId } : {}),
          ...(alterouCompetencia ? { competencia: competenciaDestino.trim() } : {}),
        },
      },
      {
        onSuccess: (atualizado) => {
          setDocumentoParaEditar(null)
          setMensagem(
            `Documento movido para ${atualizado.contaNome} (${formatCompetencia(atualizado.competencia)}).`,
          )
        },
      },
    )
  }

  function confirmarExclusao() {
    if (documentoParaExcluir === null) return

    setMensagem(null)
    remover.mutate(documentoParaExcluir.id, {
      onSuccess: () => {
        setDocumentoParaExcluir(null)
        setMensagem('Documento excluído.')
      },
    })
  }

  async function baixarOriginal(arquivoId: string, nomeOriginal?: string | null) {
    setErroDownload(null)
    setBaixandoArquivoId(arquivoId)
    try {
      await baixarArquivoOriginal(arquivoId, nomeOriginal)
    } catch (erro) {
      setErroDownload(erro)
    } finally {
      setBaixandoArquivoId(null)
    }
  }

  const total = Number(documentos.data?.total ?? 0)
  const totalPaginas = Math.max(1, Math.ceil(total / TAMANHO_PAGINA_ARQUIVOS))
  const itens = documentos.data?.itens ?? []
  const contas = contasConsulta.data ?? []
  const contasCompativeisEdicao =
    documentoParaEditar !== null ? filtrarContasCompativeis(contas, documentoParaEditar.tipo) : []

  const colunasDocumentos = criarColunasDocumentos({
    aoVerTransacoes,
    baixandoArquivoId,
    removendo: remover.isPending,
    aoBaixarOriginal: (arquivoId, nomeOriginal) => void baixarOriginal(arquivoId, nomeOriginal),
    aoEditar: abrirEdicao,
    aoSolicitarExclusao: setDocumentoParaExcluir,
  })

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileTextIcon aria-hidden="true" className="size-4" />
            Documentos vinculados ao mês
          </CardTitle>
          <CardDescription>
            {competencia === null
              ? 'Mostrando documentos de todas as competências.'
              : `Documentos da competência ${formatCompetencia(competencia)}.`}{' '}
            Corrija conta/mês quando cair no período errado, baixe o arquivo original ou inspecione
            as transações geradas.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {mensagem ? (
            <Alert>
              <CheckCircle2Icon aria-hidden="true" />
              <AlertTitle>Ação concluída</AlertTitle>
              <AlertDescription>{mensagem}</AlertDescription>
            </Alert>
          ) : null}

          {remover.isError ? (
            <Alert variant="destructive">
              <AlertCircleIcon aria-hidden="true" />
              <AlertTitle>Falha ao excluir documento</AlertTitle>
              <AlertDescription>
                {isApiError(remover.error) ? problemDetailText(remover.error) : 'Tente novamente.'}
              </AlertDescription>
            </Alert>
          ) : null}

          {erroDownload !== null ? (
            <Alert variant="destructive">
              <AlertCircleIcon aria-hidden="true" />
              <AlertTitle>Falha ao baixar arquivo original</AlertTitle>
              <AlertDescription>
                {isApiError(erroDownload) ? problemDetailText(erroDownload) : 'Tente novamente.'}
              </AlertDescription>
            </Alert>
          ) : null}

          {documentos.isError ? (
            <ErrorState
              erro={documentos.error}
              aoTentarNovamente={() => void documentos.refetch()}
            />
          ) : documentos.isPending ? (
            <Skeleton className="h-32 w-full" />
          ) : itens.length === 0 ? (
            <EmptyState
              titulo="Nenhum documento encontrado"
              descricao="Envie uma fatura ou extrato para começar."
            />
          ) : (
            <>
              <DataTable
                dados={itens}
                colunas={colunasDocumentos}
                chaveLinha={(doc) => doc.id}
                testId="documentos-tabela"
              />

              {totalPaginas > 1 ? (
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Página {pagina} de {totalPaginas} ({total} documento(s))
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={pagina <= 1}
                      onClick={() => setPagina((atual) => Math.max(1, atual - 1))}
                    >
                      Anterior
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={pagina >= totalPaginas}
                      onClick={() => setPagina((atual) => Math.min(totalPaginas, atual + 1))}
                    >
                      Próxima
                    </Button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={documentoParaEditar !== null}
        onOpenChange={(aberto) => {
          if (!aberto && !editar.isPending) {
            setDocumentoParaEditar(null)
          }
        }}
      >
        <DialogContent data-testid="documento-editar-dialogo">
          <DialogHeader>
            <DialogTitle>Corrigir documento</DialogTitle>
            <DialogDescription>
              {documentoParaEditar !== null
                ? `Altere a conta vinculada ou a competência de ${documentoParaEditar.tipo} (${documentoParaEditar.contaNome}). Todas as ${String(documentoParaEditar.qtdTransacoes)} transações serão movidas juntas.`
                : ''}
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4" onSubmit={salvarEdicao}>
            {editar.isError ? (
              <Alert variant="destructive">
                <AlertCircleIcon aria-hidden="true" />
                <AlertTitle>Não foi possível corrigir o documento</AlertTitle>
                <AlertDescription>
                  {isApiError(editar.error) ? problemDetailText(editar.error) : 'Tente novamente.'}
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="documento-editar-conta">
                {documentoParaEditar?.tipo === 'Fatura' ? 'Cartão de crédito' : 'Conta bancária'}
              </Label>
              <select
                id="documento-editar-conta"
                className={CLASSE_SELECT}
                value={contaDestinoId}
                disabled={contasCompativeisEdicao.length === 0}
                onChange={(evento) => setContaDestinoId(evento.target.value)}
              >
                {documentoParaEditar?.contaIncompativel ? (
                  <option value="">
                    {contasCompativeisEdicao.length === 0
                      ? documentoParaEditar.tipo === 'Fatura'
                        ? 'Nenhum cartão de crédito cadastrado'
                        : 'Nenhuma conta bancária cadastrada'
                      : documentoParaEditar.tipo === 'Fatura'
                        ? 'Selecione o cartão de crédito…'
                        : 'Selecione a conta bancária…'}
                  </option>
                ) : contasCompativeisEdicao.length === 0 && documentoParaEditar !== null ? (
                  <option value={documentoParaEditar.contaId}>
                    {documentoParaEditar.contaNome}
                  </option>
                ) : null}
                {contasCompativeisEdicao.map((conta) => (
                  <option key={conta.id} value={conta.id}>
                    {conta.nome} ({conta.bancoNome} · {conta.titularNome})
                  </option>
                ))}
              </select>
              {documentoParaEditar?.contaIncompativel && contasCompativeisEdicao.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {documentoParaEditar.tipo === 'Fatura'
                    ? 'Cadastre um cartão de crédito em Configurações → Contas para vincular esta fatura.'
                    : 'Cadastre uma conta corrente, investimento ou carteira em Configurações → Contas para vincular este extrato.'}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="documento-editar-competencia">Competência</Label>
              <Input
                id="documento-editar-competencia"
                type="month"
                value={competenciaDestino}
                onChange={(evento) => setCompetenciaDestino(evento.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={editar.isPending}
                onClick={() => setDocumentoParaEditar(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={editar.isPending}>
                {editar.isPending ? 'Salvando…' : 'Salvar correção'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={documentoParaExcluir !== null}
        onOpenChange={(aberto) => {
          if (!aberto && !remover.isPending) {
            setDocumentoParaExcluir(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir documento importado?</DialogTitle>
            <DialogDescription>
              {documentoParaExcluir !== null
                ? `O documento ${documentoParaExcluir.tipo} de "${documentoParaExcluir.contaNome}" (${formatCompetencia(documentoParaExcluir.competencia)}) e suas ${String(documentoParaExcluir.qtdTransacoes)} transações serão removidos. Alertas abertos ligados a ele serão resolvidos e o arquivo original permanecerá salvo.`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={remover.isPending}
              onClick={() => setDocumentoParaExcluir(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={remover.isPending}
              onClick={confirmarExclusao}
            >
              {remover.isPending ? 'Excluindo…' : 'Confirmar exclusão'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
