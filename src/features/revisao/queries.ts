import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obterCatalogo } from '@/lib/api/catalogo'
import { queryKeys } from '@/lib/api/query-keys'
import {
  aplicarRetroativo,
  aprovarRevisao,
  corrigirRevisao,
  listarRevisao,
  type RequisicaoAplicacaoRetroativa,
  type RequisicaoCorrecaoRevisao,
} from '@/features/revisao/api'

/**
 * Hooks de estado de servidor da fila de revisão.
 *
 * A tela não decide nada sobre o item: aprovar, corrigir e aplicar retroativo
 * devolvem o estado final e invalidam os caches afetados — a fila sempre vem do
 * servidor (`docs/08-frontend.md` §6, regras 2 e 3).
 */

/** Sentinela usada nas chaves quando a API decide a competência efetiva. */
const COMPETENCIA_AUTOMATICA = 'atual'

/** O catálogo muda raramente; cinco minutos evitam refetch a cada diálogo. */
const INTERVALO_CATALOGO_MS = 5 * 60 * 1000

export function chaveRevisao(competencia: string | null) {
  return queryKeys.revisao(competencia ?? COMPETENCIA_AUTOMATICA)
}

/** Fila de revisão da competência selecionada. */
export function useFilaRevisao(competencia: string | null) {
  return useQuery({
    queryKey: chaveRevisao(competencia),
    queryFn: () => listarRevisao(competencia),
  })
}

/**
 * Categorias disponíveis para a correção manual.
 *
 * Vive na feature porque `src/hooks/` não faz parte do que uma feature pode
 * importar; a chave é a mesma do catálogo global, então não há requisição extra.
 */
export function useCategoriasDoCatalogo() {
  return useQuery({
    queryKey: queryKeys.catalogo(),
    queryFn: obterCatalogo,
    staleTime: INTERVALO_CATALOGO_MS,
    select: (catalogo) => catalogo.categorias,
  })
}

/** Aprova o item com a categoria sugerida; o item sai da fila. */
export function useAprovarRevisao(competencia: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (transacaoId: string) => aprovarRevisao(transacaoId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: chaveRevisao(competencia) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.documentosTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.lancamentosTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}

export interface CorrigirRevisaoVariaveis {
  readonly transacaoId: string
  readonly requisicao: RequisicaoCorrecaoRevisao
}

/** Corrige a categoria e cria a regra manual do estabelecimento. */
export function useCorrigirRevisao(competencia: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ transacaoId, requisicao }: CorrigirRevisaoVariaveis) =>
      corrigirRevisao(transacaoId, requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: chaveRevisao(competencia) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.documentosTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.lancamentosTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}

export interface AplicarRetroativoVariaveis {
  readonly transacaoId: string
  /** `null` deixa a API escolher a competência inicial. */
  readonly requisicao: RequisicaoAplicacaoRetroativa | null
}

/** Reaplica a regra manual em competências anteriores; cruza meses. */
export function useAplicarRetroativo(competencia: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ transacaoId, requisicao }: AplicarRetroativoVariaveis) =>
      aplicarRetroativo(transacaoId, requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: chaveRevisao(competencia) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.documentosTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.lancamentosTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ])
    },
  })
}
