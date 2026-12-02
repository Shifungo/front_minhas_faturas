import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obterCatalogo } from '@/lib/api/catalogo'
import { queryKeys, type LancamentoFiltro } from '@/lib/api/query-keys'
import {
  editarTransacao,
  listarTransacoes,
  type RequisicaoEdicaoTransacao,
} from '@/features/transacoes/api'

/**
 * Estado de servidor da visão consolidada.
 *
 * A chave é a mesma do log de lançamentos porque o endpoint é o mesmo: editar
 * aqui atualiza a lista lá, sem cache duplicado.
 */

const INTERVALO_CATALOGO_MS = 5 * 60 * 1000

export function useTransacoes(filtro: LancamentoFiltro) {
  return useQuery({
    queryKey: queryKeys.lancamentos(filtro),
    queryFn: () => listarTransacoes(filtro),
  })
}

/** Contas e categorias para o filtro e o formulário de edição. */
export function useCatalogoDasTransacoes() {
  return useQuery({
    queryKey: queryKeys.catalogo(),
    queryFn: obterCatalogo,
    staleTime: INTERVALO_CATALOGO_MS,
  })
}

export interface EditarTransacaoVariaveis {
  readonly id: string
  readonly requisicao: RequisicaoEdicaoTransacao
}

export function useEditarTransacao() {
  const cliente = useQueryClient()

  return useMutation({
    mutationFn: ({ id, requisicao }: EditarTransacaoVariaveis) =>
      editarTransacao(id, requisicao),
    onSuccess: () =>
      Promise.all([
        cliente.invalidateQueries({ queryKey: queryKeys.lancamentosTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.conciliacaoTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
      ]),
  })
}
