import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/api/query-keys'
import type { AlertaFiltro } from '@/lib/api/query-keys'
import { gerarAlertas, listarAlertas, resolverAlerta } from '@/features/alertas/api'

/**
 * Consultas e mutações de alertas.
 *
 * Resolver ou gerar alertas muda a lista e o resumo diário do consultor, então
 * as duas chaves são invalidadas depois de cada escrita (§6, regra 3).
 */

export function useAlertas(filtro: AlertaFiltro = {}) {
  return useQuery({
    queryKey: queryKeys.alertas(filtro),
    queryFn: () => listarAlertas(filtro),
  })
}

function useInvalidarAlertas() {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() })
    void queryClient.invalidateQueries({ queryKey: queryKeys.documentosTodos() })
    void queryClient.invalidateQueries({ queryKey: queryKeys.resumoDiarioTodos() })
  }
}

export function useResolverAlerta() {
  const invalidar = useInvalidarAlertas()

  return useMutation({
    mutationFn: (id: string) => resolverAlerta(id),
    onSuccess: () => {
      invalidar()
    },
  })
}

export function useGerarAlertas() {
  const invalidar = useInvalidarAlertas()

  return useMutation({
    mutationFn: () => gerarAlertas(),
    onSuccess: () => {
      invalidar()
    },
  })
}
