import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/api/query-keys'
import {
  criarCategoria,
  criarConta,
  criarDespesaRecorrente,
  criarMeta,
  criarOrcamento,
  criarPrevisto,
  criarReceitaRecorrente,
  criarRegra,
  editarConta,
  listarBancos,
  listarCategorias,
  listarContas,
  listarDespesasRecorrentes,
  listarMetas,
  listarOrcamentos,
  listarPrevistos,
  listarReceitasRecorrentes,
  listarRegras,
  listarTitulares,
  removerCategoria,
  removerConta,
  removerDespesaRecorrente,
  removerMeta,
  removerOrcamento,
  removerPrevisto,
  removerReceitaRecorrente,
  removerRegra,
  type RequisicaoCriarCategoria,
  type RequisicaoCriarCategoriaRegra,
  type RequisicaoCriarConta,
  type RequisicaoCriarDespesaRecorrente,
  type RequisicaoCriarLancamentoPrevisto,
  type RequisicaoCriarMeta,
  type RequisicaoCriarOrcamento,
  type RequisicaoCriarReceitaRecorrente,
  type RequisicaoEditarConta,
} from '@/features/configuracoes/api'

const CINCO_MINUTOS = 5 * 60 * 1000

export function useBancos() {
  return useQuery({
    queryKey: queryKeys.bancos(),
    queryFn: listarBancos,
    staleTime: CINCO_MINUTOS,
  })
}

export function useTitulares() {
  return useQuery({
    queryKey: queryKeys.titulares(),
    queryFn: listarTitulares,
    staleTime: CINCO_MINUTOS,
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

export function useDespesasRecorrentes() {
  return useQuery({
    queryKey: queryKeys.despesasRecorrentes(false),
    queryFn: listarDespesasRecorrentes,
  })
}

export function useCriarDespesaRecorrente() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requisicao: RequisicaoCriarDespesaRecorrente) =>
      criarDespesaRecorrente(requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.despesasRecorrentesTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}

export function useRemoverDespesaRecorrente() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removerDespesaRecorrente(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.despesasRecorrentesTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}

export function useReceitasRecorrentes() {
  return useQuery({
    queryKey: queryKeys.receitasRecorrentes(false),
    queryFn: listarReceitasRecorrentes,
  })
}

export function useCriarReceitaRecorrente() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requisicao: RequisicaoCriarReceitaRecorrente) =>
      criarReceitaRecorrente(requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.receitasRecorrentesTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}

export function useRemoverReceitaRecorrente() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removerReceitaRecorrente(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.receitasRecorrentesTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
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
