import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obterCatalogo } from '@/lib/api/catalogo'
import { queryKeys, type LancamentoFiltro } from '@/lib/api/query-keys'
import {
  criarLancamento,
  descartarLancamento,
  editarLancamento,
  listarLancamentos,
  type RequisicaoEdicaoLancamento,
  type RequisicaoLancamento,
} from '@/features/lancamentos/api'

/**
 * Estado de servidor do log de lançamentos.
 *
 * Chaves sempre vindas de `lib/api/query-keys.ts` (`docs/08-frontend.md` §6,
 * regra 3): a lista inclui status e competência, e toda escrita invalida o
 * prefixo de lançamentos, porque conciliação e relatórios dependem dele.
 */

const INTERVALO_CATALOGO_MS = 5 * 60 * 1000

export function useLancamentos(filtro: LancamentoFiltro) {
  return useQuery({
    queryKey: queryKeys.lancamentos(filtro),
    queryFn: () => listarLancamentos(filtro),
  })
}

/**
 * Contas e categorias para os seletores.
 *
 * Reaproveita a chave compartilhada do catálogo para não duplicar a chamada;
 * `src/hooks/` não faz parte da superfície de importação de features (§6).
 */
export function useCatalogoDoLancamento() {
  return useQuery({
    queryKey: queryKeys.catalogo(),
    queryFn: obterCatalogo,
    staleTime: INTERVALO_CATALOGO_MS,
  })
}

function useInvalidarEscritas() {
  const cliente = useQueryClient()

  return () =>
    Promise.all([
      cliente.invalidateQueries({ queryKey: queryKeys.lancamentosTodos() }),
      cliente.invalidateQueries({ queryKey: queryKeys.conciliacaoTodos() }),
      cliente.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
      cliente.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
    ])
}

export function useCriarLancamento() {
  const invalidar = useInvalidarEscritas()

  return useMutation({
    mutationFn: (requisicao: RequisicaoLancamento) => criarLancamento(requisicao),
    onSuccess: () => void invalidar(),
  })
}

export interface EditarLancamentoVariaveis {
  readonly id: string
  readonly requisicao: RequisicaoEdicaoLancamento
}

export function useEditarLancamento() {
  const invalidar = useInvalidarEscritas()

  return useMutation({
    mutationFn: ({ id, requisicao }: EditarLancamentoVariaveis) => editarLancamento(id, requisicao),
    onSuccess: () => void invalidar(),
  })
}

export function useDescartarLancamento() {
  const invalidar = useInvalidarEscritas()

  return useMutation({
    mutationFn: (id: string) => descartarLancamento(id),
    onSuccess: () => void invalidar(),
  })
}
