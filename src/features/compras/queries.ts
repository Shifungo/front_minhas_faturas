import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obterCatalogo } from '@/lib/api/catalogo'
import { queryKeys } from '@/lib/api/query-keys'
import { criarCompra, obterCompra, type RequisicaoCompra } from '@/features/compras/api'

/**
 * Estado de servidor das compras parceladas.
 *
 * A compra criada muda o fluxo futuro (parcelas), então toda escrita invalida
 * compras, lançamentos, conciliação, relatórios e fluxo de caixa — a mesma
 * regra de invalidação usada pelo log de lançamentos.
 */

const INTERVALO_CATALOGO_MS = 5 * 60 * 1000

/** Contas e categorias para o formulário; chave compartilhada do catálogo. */
export function useCatalogoDaCompra() {
  return useQuery({
    queryKey: queryKeys.catalogo(),
    queryFn: obterCatalogo,
    staleTime: INTERVALO_CATALOGO_MS,
  })
}

/** Detalhe por identificador; desabilitada enquanto não houver id. */
export function useCompra(id: string | null) {
  return useQuery({
    queryKey: queryKeys.compra(id ?? 'sem-id'),
    queryFn: () => obterCompra(id ?? ''),
    enabled: id !== null && id !== '',
  })
}

export function useCriarCompra() {
  const cliente = useQueryClient()

  return useMutation({
    mutationFn: (requisicao: RequisicaoCompra) => criarCompra(requisicao),
    onSuccess: () =>
      Promise.all([
        cliente.invalidateQueries({ queryKey: queryKeys.comprasTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.lancamentosTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.conciliacaoTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ]),
  })
}
