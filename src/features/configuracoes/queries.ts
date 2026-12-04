import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/api/query-keys'
import {
  buscarTransacoesParaRecorrencia,
  criarCategoria,
  criarConta,
  criarMeta,
  criarOrcamento,
  criarPrevisto,
  criarRecorrencia,
  criarRegra,
  criarTitular,
  desvincularTransacaoRecorrencia,
  editarConta,
  editarRecorrencia,
  editarTitular,
  justificarRecorrencia,
  listarBancos,
  listarCategorias,
  listarContas,
  listarMetas,
  listarOcorrenciasRecorrencia,
  listarOrcamentos,
  listarPrevistos,
  listarRecorrencias,
  listarRegras,
  listarTitulares,
  obterConfiguracaoFinanceira,
  removerCategoria,
  removerConta,
  removerJustificativaRecorrencia,
  removerMeta,
  removerOrcamento,
  removerOverrideConfiguracaoFinanceira,
  removerPrevisto,
  removerRecorrencia,
  removerRegra,
  salvarConfiguracaoFinanceira,
  vincularTransacaoRecorrencia,
  type DirecaoRecorrencia,
  type RequisicaoAtualizarConfiguracaoFinanceira,
  type RequisicaoCriarCategoria,
  type RequisicaoCriarCategoriaRegra,
  type RequisicaoCriarConta,
  type RequisicaoCriarLancamentoPrevisto,
  type RequisicaoCriarMeta,
  type RequisicaoCriarOrcamento,
  type RequisicaoCriarRecorrencia,
  type RequisicaoCriarTitular,
  type RequisicaoEditarConta,
  type RequisicaoEditarRecorrencia,
  type RequisicaoEditarTitular,
  type RequisicaoJustificarRecorrencia,
  type RequisicaoVincularTransacaoRecorrencia,
  type TipoJustificativaRecorrencia,
} from '@/features/configuracoes/api'

const CINCO_MINUTOS = 5 * 60 * 1000

export function useBancos() {
  return useQuery({
    queryKey: queryKeys.bancos(),
    queryFn: listarBancos,
    staleTime: CINCO_MINUTOS,
  })
}

export function useTitulares(incluirInativos = false) {
  return useQuery({
    queryKey: queryKeys.titulares(incluirInativos),
    queryFn: () => listarTitulares(incluirInativos),
    staleTime: CINCO_MINUTOS,
  })
}

export function useCriarTitular() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requisicao: RequisicaoCriarTitular) => criarTitular(requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.titularesTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.catalogo() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}

export function useEditarTitular() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, requisicao }: { id: string; requisicao: RequisicaoEditarTitular }) =>
      editarTitular(id, requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.titularesTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.catalogo() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.contasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}

export function useConfiguracaoFinanceira(titularId: string | null) {
  return useQuery({
    queryKey: queryKeys.configuracaoFinanceira(titularId),
    queryFn: () => obterConfiguracaoFinanceira(titularId),
  })
}

export function useSalvarConfiguracaoFinanceira() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      titularId,
      requisicao,
    }: {
      titularId: string | null
      requisicao: RequisicaoAtualizarConfiguracaoFinanceira
    }) => salvarConfiguracaoFinanceira(titularId, requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.configuracaoFinanceiraTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
      ])
    },
  })
}

export function useRemoverOverrideConfiguracaoFinanceira() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (titularId: string) => removerOverrideConfiguracaoFinanceira(titularId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.configuracaoFinanceiraTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
      ])
    },
  })
}

export function useContasCadastro() {
  return useQuery({
    queryKey: queryKeys.contas(false),
    queryFn: () => listarContas(false),
  })
}

export function useCriarConta() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requisicao: RequisicaoCriarConta) => criarConta(requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.contasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.catalogo() }),
      ])
    },
  })
}

export function useEditarConta() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, requisicao }: { id: string; requisicao: RequisicaoEditarConta }) =>
      editarConta(id, requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.contasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.catalogo() }),
      ])
    },
  })
}

export function useRemoverConta() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removerConta(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.contasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.catalogo() }),
      ])
    },
  })
}

export function useCategoriasCadastro() {
  return useQuery({
    queryKey: queryKeys.categoriasCadastro(false),
    queryFn: () => listarCategorias(false),
  })
}

export function useCriarCategoria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requisicao: RequisicaoCriarCategoria) => criarCategoria(requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.categoriasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.catalogo() }),
      ])
    },
  })
}

export function useRemoverCategoria() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removerCategoria(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.categoriasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.catalogo() }),
      ])
    },
  })
}

export function useRegrasCadastro() {
  return useQuery({
    queryKey: queryKeys.categoriaRegras(false),
    queryFn: () => listarRegras(false),
  })
}

export function useCriarRegra() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requisicao: RequisicaoCriarCategoriaRegra) => criarRegra(requisicao),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.categoriaRegrasTodas() })
    },
  })
}

export function useRemoverRegra() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removerRegra(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.categoriaRegrasTodas() })
    },
  })
}

export function useRecorrencias(direcao?: DirecaoRecorrencia) {
  return useQuery({
    queryKey: queryKeys.recorrencias(direcao, false),
    queryFn: () => listarRecorrencias(direcao, false),
  })
}

export function useOcorrenciasRecorrencia(id: string | null, meses = 12, ate?: string) {
  return useQuery({
    queryKey: queryKeys.recorrenciaOcorrencias(id ?? 'nenhuma', meses, ate),
    queryFn: () => listarOcorrenciasRecorrencia(id!, meses, ate),
    enabled: id !== null && id !== '',
  })
}

export function useTransacoesParaRecorrencia(
  params: { busca?: string; competencia?: string; contaId?: string; apenasSemRecorrencia?: boolean },
  enabled: boolean,
) {
  return useQuery({
    queryKey: [
      'configuracoes',
      'transacoes-para-recorrencia',
      params.busca ?? '',
      params.competencia ?? '',
      params.contaId ?? '',
      params.apenasSemRecorrencia ?? false,
    ] as const,
    queryFn: () => buscarTransacoesParaRecorrencia(params),
    enabled,
  })
}

export function useCriarRecorrencia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requisicao: RequisicaoCriarRecorrencia) => criarRecorrencia(requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.recorrenciasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.categoriaRegrasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
      ])
    },
  })
}

export function useEditarRecorrencia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, requisicao }: { id: string; requisicao: RequisicaoEditarRecorrencia }) =>
      editarRecorrencia(id, requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.recorrenciasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
      ])
    },
  })
}

export function useRemoverRecorrencia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removerRecorrencia(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.recorrenciasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
      ])
    },
  })
}

export function useVincularTransacaoRecorrencia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      recorrenciaId,
      requisicao,
    }: {
      recorrenciaId: string
      requisicao: RequisicaoVincularTransacaoRecorrencia
    }) => vincularTransacaoRecorrencia(recorrenciaId, requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.recorrenciasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.categoriaRegrasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
      ])
    },
  })
}

export function useDesvincularTransacaoRecorrencia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ recorrenciaId, transacaoId }: { recorrenciaId: string; transacaoId: string }) =>
      desvincularTransacaoRecorrencia(recorrenciaId, transacaoId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.recorrenciasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
      ])
    },
  })
}

export function useJustificarRecorrencia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      recorrenciaId,
      competencia,
      requisicao,
    }: {
      recorrenciaId: string
      competencia: string
      requisicao: RequisicaoJustificarRecorrencia
    }) => justificarRecorrencia(recorrenciaId, competencia, requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.recorrenciasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
      ])
    },
  })
}

export function useRemoverJustificativaRecorrencia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      recorrenciaId,
      competencia,
      tipo,
    }: {
      recorrenciaId: string
      competencia: string
      tipo: TipoJustificativaRecorrencia
    }) => removerJustificativaRecorrencia(recorrenciaId, competencia, tipo),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.recorrenciasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
      ])
    },
  })
}

export function usePrevistos() {
  return useQuery({
    queryKey: queryKeys.previstos(),
    queryFn: listarPrevistos,
  })
}

export function useCriarPrevisto() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requisicao: RequisicaoCriarLancamentoPrevisto) => criarPrevisto(requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.previstos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}

export function useRemoverPrevisto() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removerPrevisto(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.previstos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}

export function useOrcamentos() {
  return useQuery({
    queryKey: queryKeys.orcamentos(),
    queryFn: listarOrcamentos,
  })
}

export function useCriarOrcamento() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requisicao: RequisicaoCriarOrcamento) => criarOrcamento(requisicao),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.orcamentosTodos() })
    },
  })
}

export function useRemoverOrcamento() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removerOrcamento(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.orcamentosTodos() })
    },
  })
}

export function useMetas() {
  return useQuery({
    queryKey: queryKeys.metas(false),
    queryFn: listarMetas,
  })
}

export function useCriarMeta() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requisicao: RequisicaoCriarMeta) => criarMeta(requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.metasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}

export function useRemoverMeta() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removerMeta(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.metasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}
