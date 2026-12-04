import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { queryKeys } from '@/lib/api/query-keys'
import {
  confirmarUpload,
  dispensarDocumento,
  editarDocumento,
  enviarArquivo,
  listarArquivos,
  listarContasAtivas,
  listarDocumentos,
  listarResumoCompetencias,
  obterCobertura,
  obterDocumento,
  removerDocumento,
  reprocessarArquivo,
  solicitarUrlUpload,
  TAMANHO_PAGINA_ARQUIVOS,
  type ArquivoResumido,
  type PaginaArquivos,
  type RequisicaoDispensa,
  type RequisicaoEditarDocumento,
} from '@/features/ingestao/api'

/**
 * Hooks de estado de servidor da feature de ingestão.
 *
 * Toda a regra de "quando buscar de novo" mora aqui; as telas apenas renderizam.
 * A competência entra como prefixo das chaves de cache
 * (`docs/08-frontend.md` §6, regra 3) e o polling segue o §5.4: 3 s enquanto
 * existir arquivo em `Pendente` ou `Processando`, desligado fora disso.
 */

/** Sentinela usada nas chaves quando a API decide a competência efetiva. */
const COMPETENCIA_AUTOMATICA = 'atual'

/** Intervalo do acompanhamento de processamento (`docs/08-frontend.md` §5.4). */
export const INTERVALO_POLLING_MS = 3_000

export type EtapaUpload = 'enviando' | 'confirmando'

export function chaveCobertura(competencia: string | null) {
  return queryKeys.cobertura(competencia ?? COMPETENCIA_AUTOMATICA)
}

export function arquivoEmProcessamento(arquivo: Pick<ArquivoResumido, 'status'>): boolean {
  return arquivo.status === 'Pendente' || arquivo.status === 'Processando'
}

export function paginaTemProcessamento(pagina: PaginaArquivos | undefined): boolean {
  return pagina?.itens.some(arquivoEmProcessamento) ?? false
}

/** Contas ativas para o seletor de conta no upload (`GET /api/contas`). */
export function useContasUpload() {
  return useQuery({
    queryKey: queryKeys.contas(false),
    queryFn: listarContasAtivas,
  })
}

/** Cobertura de documentos da competência selecionada. */
export function useCobertura(competencia: string | null) {
  return useQuery({
    queryKey: chaveCobertura(competencia),
    queryFn: () => obterCobertura(competencia),
  })
}

/**
 * Lista paginada de arquivos com polling condicional.
 *
 * Quando a última página deixa de ter arquivos em processamento, a cobertura é
 * invalidada uma única vez: novos documentos mudam o que falta no mês.
 */
export function useArquivos(
  pagina: number,
  competencia: string | null,
  filtrarPorCompetencia = false,
) {
  const queryClient = useQueryClient()
  const competenciaFiltro = filtrarPorCompetencia ? competencia : null

  const consulta = useQuery({
    queryKey: queryKeys.arquivos(
      { pagina, tamanhoPagina: TAMANHO_PAGINA_ARQUIVOS },
      competenciaFiltro,
    ),
    queryFn: () => listarArquivos(pagina, TAMANHO_PAGINA_ARQUIVOS, competenciaFiltro),
    refetchInterval: (consultaAtual) =>
      paginaTemProcessamento(consultaAtual.state.data) ? INTERVALO_POLLING_MS : false,
  })

  const emProcessamento = paginaTemProcessamento(consulta.data)
  const anterior = useRef(emProcessamento)

  useEffect(() => {
    if (anterior.current && !emProcessamento) {
      void queryClient.invalidateQueries({ queryKey: chaveCobertura(competencia) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.coberturaTodas() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.documentosTodos() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.transacoesTodos() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.revisaoTodas() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() })
    }

    anterior.current = emProcessamento
  }, [competencia, emProcessamento, queryClient])

  return consulta
}

export interface EnviarArquivoVariaveis {
  readonly arquivo: File
  /** Conta escolhida pelo usuário para vincular o documento extraído. */
  readonly contaId: string | null
  /** Notifica a tela entre os passos 1→2 e 2→3 do upload. */
  readonly aoMudarEtapa?: (etapa: EtapaUpload) => void
}

export interface ResultadoEnvioArquivo {
  readonly arquivoId: string
  readonly status: string
}

/**
 * Upload em três passos (`docs/08-frontend.md` §5.4).
 *
 * 1. `POST /api/arquivos/upload-url` reserva o arquivo e devolve o SAS;
 * 2. `PUT` direto no storage, sem passar pelo host do frontend nem pela API;
 * 3. `POST /api/arquivos` confirma e enfileira o processamento (202).
 */
export function useEnviarArquivo(competencia: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      arquivo,
      contaId,
      aoMudarEtapa,
    }: EnviarArquivoVariaveis): Promise<ResultadoEnvioArquivo> => {
      const mimeType = arquivo.type.trim() === '' ? null : arquivo.type

      aoMudarEtapa?.('enviando')

      const url = await solicitarUrlUpload({
        nomeOriginal: arquivo.name,
        mimeType,
        tamanhoBytes: arquivo.size,
        origem: 'Upload',
        contaId,
        competencia,
      })

      await enviarArquivo(url, arquivo)

      aoMudarEtapa?.('confirmando')

      const confirmacao = await confirmarUpload({
        arquivoId: url.arquivoId,
        nomeOriginal: arquivo.name,
        mimeType,
        tamanhoBytes: arquivo.size,
        contaId,
        competencia,
      })

      return { arquivoId: confirmacao.arquivoId, status: confirmacao.status }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.arquivosTodos() }),
        queryClient.invalidateQueries({ queryKey: chaveCobertura(competencia) }),
      ])
    },
  })
}

/** Dispensa do documento esperado para uma conta/competência (204). */
export function useDispensarDocumento(competencia: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (requisicao: RequisicaoDispensa) => dispensarDocumento(requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: chaveCobertura(competencia) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.coberturaTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.documentosTodos() }),
      ])
    },
  })
}

export interface ReprocessarArquivoVariaveis {
  readonly id: string
  readonly substituirDocumento?: boolean
}

/** Devolve um arquivo à fila de processamento (202). */
export function useReprocessarArquivo(competencia: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, substituirDocumento = false }: ReprocessarArquivoVariaveis) =>
      reprocessarArquivo(id, substituirDocumento),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.arquivosTodos() }),
        queryClient.invalidateQueries({ queryKey: chaveCobertura(competencia) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.coberturaTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.documentosTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.revisaoTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
      ])
    },
  })
}

/** Lista paginada dos documentos importados para a competência ativa (`GET /api/documentos`). */
export function useDocumentos(pagina: number, competencia: string | null) {
  return useQuery({
    queryKey: queryKeys.documentos(
      pagina,
      TAMANHO_PAGINA_ARQUIVOS,
      competencia ?? undefined,
    ),
    queryFn: () => listarDocumentos(pagina, TAMANHO_PAGINA_ARQUIVOS, competencia),
  })
}

/** Exclui um documento importado e invalida todas as telas afetadas (`DELETE /api/documentos/{id}`). */
export function useRemoverDocumento(competencia: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => removerDocumento(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.documentosTodos() }),
        queryClient.invalidateQueries({ queryKey: chaveCobertura(competencia) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.coberturaTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.revisaoTodas() }),
      ])
    },
  })
}

/** Resumo de progresso mês a mês (`GET /api/documentos/competencias`). */
export function useResumoCompetencias(limite = 12) {
  return useQuery({
    queryKey: queryKeys.resumoCompetencias(limite),
    queryFn: () => listarResumoCompetencias(limite),
  })
}

/** Detalhe de um documento com suas transações (`GET /api/documentos/{id}`). */
export function useDocumentoDetalhe(id: string | null) {
  return useQuery({
    queryKey: queryKeys.documento(id ?? ''),
    queryFn: () => obterDocumento(id!),
    enabled: id !== null && id !== '',
  })
}

export interface EditarDocumentoVariaveis {
  readonly id: string
  readonly requisicao: RequisicaoEditarDocumento
}

/** Corrige conta e/ou competência de um documento (`PATCH /api/documentos/{id}`). */
export function useEditarDocumento() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, requisicao }: EditarDocumentoVariaveis) =>
      editarDocumento(id, requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.documentosTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.coberturaTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.revisaoTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
      ])
    },
  })
}
