import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obterCatalogo } from '@/lib/api/catalogo'
import { queryKeys, type TransacaoFiltro } from '@/lib/api/query-keys'
import {
  criarRecorrenciaDaTransacao,
  editarTransacao,
  listarRecorrenciasParaVinculo,
  listarTransacoes,
  type RequisicaoCriarRecorrenciaTransacao,
  type RequisicaoEdicaoTransacao,
} from '@/features/transacoes/api'

const INTERVALO_CATALOGO_MS = 5 * 60 * 1000

export function useTransacoes(filtro: TransacaoFiltro) {
  return useQuery({
    queryKey: queryKeys.transacoes(filtro),
    queryFn: () => listarTransacoes(filtro),
  })
}

export function useCatalogoDasTransacoes() {
  return useQuery({
    queryKey: queryKeys.catalogo(),
    queryFn: obterCatalogo,
    staleTime: INTERVALO_CATALOGO_MS,
  })
}

export function useRecorrenciasParaTransacoes() {
  return useQuery({
    queryKey: queryKeys.recorrencias(undefined, false),
    queryFn: listarRecorrenciasParaVinculo,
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
        cliente.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.documentosTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.revisaoTodas() }),
        cliente.invalidateQueries({ queryKey: queryKeys.conciliacaoTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.categoriaRegrasTodas() }),
        cliente.invalidateQueries({ queryKey: queryKeys.recorrenciasTodas() }),
        cliente.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.resumoDiarioTodos() }),
      ]),
  })
}

export function useCriarRecorrenciaDaTransacao() {
  const cliente = useQueryClient()

  return useMutation({
    mutationFn: (requisicao: RequisicaoCriarRecorrenciaTransacao) =>
      criarRecorrenciaDaTransacao(requisicao),
    onSuccess: () =>
      Promise.all([
        cliente.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.recorrenciasTodas() }),
        cliente.invalidateQueries({ queryKey: queryKeys.categoriaRegrasTodas() }),
        cliente.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        cliente.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
      ]),
  })
}
