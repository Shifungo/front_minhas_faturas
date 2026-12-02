import { useQuery } from '@tanstack/react-query'
import { obterCatalogo } from '@/lib/api/catalogo'
import { queryKeys } from '@/lib/api/query-keys'

/**
 * Contas e categorias do usuário autenticado.
 *
 * Referência muda pouco, então o cache fica "fresco" por cinco minutos para
 * não repetir a chamada a cada troca de tela.
 */
export function useCatalogo() {
  return useQuery({
    queryKey: queryKeys.catalogo(),
    queryFn: obterCatalogo,
    staleTime: 5 * 60 * 1000,
  })
}
