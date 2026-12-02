import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { queryKeys } from '@/lib/api/query-keys'
import {
  confirmarConciliacao,
  fecharCompetencia,
  listarLancamentosPendentes,
  listarSugestoes,
  reverterConciliacao,
  type RequisicaoConfirmacaoConciliacao,
  type RequisicaoFechamentoCompetencia,
} from '@/features/conciliacao/api'

/**
 * Hooks de estado de servidor da conciliação.
 *
 * Confirmar, reverter e fechar mudam lançamentos, relatórios e alertas; por isso
 * todos invalidam os prefixos compartilhados em `lib/api/query-keys.ts`
 * (`docs/08-frontend.md` §6, regra 3).
 */

/** Sentinela usada nas chaves quando a API decide a competência efetiva. */
const COMPETENCIA_AUTOMATICA = 'atual'

export function chaveSugestoes(competencia: string | null) {
  return queryKeys.conciliacaoSugestoes(competencia ?? COMPETENCIA_AUTOMATICA)
}

/** Chave dos pendentes; replica a usada pela tela de lançamentos. */
export function chavePendentes(competencia: string | null) {
  return queryKeys.lancamentos(
    competencia === null || competencia === ''
      ? { status: 'Pendente' }
      : { status: 'Pendente', competencia },
  )
}

async function invalidarEscritas(queryClient: QueryClient) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.conciliacaoTodos() }),
    queryClient.invalidateQueries({ queryKey: queryKeys.lancamentosTodos() }),
    queryClient.invalidateQueries({ queryKey: queryKeys.relatoriosTodos() }),
    queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
  ])
}

/** Pares log ↔ transação na faixa de sugestão da competência. */
export function useSugestoes(competencia: string | null) {
  return useQuery({
    queryKey: chaveSugestoes(competencia),
    queryFn: () => listarSugestoes(competencia),
  })
}

/** Candidatos a entrar num grupo N:1 junto da sugestão confirmada. */
export function useLancamentosPendentes(competencia: string | null) {
  return useQuery({
    queryKey: chavePendentes(competencia),
    queryFn: () => listarLancamentosPendentes(competencia),
  })
}

export function useConfirmarConciliacao() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (requisicao: RequisicaoConfirmacaoConciliacao) =>
      confirmarConciliacao(requisicao),
    onSuccess: () => invalidarEscritas(queryClient),
  })
}

export function useReverterConciliacao() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (grupoId: string) => reverterConciliacao(grupoId),
    onSuccess: () => invalidarEscritas(queryClient),
  })
}

export function useFecharCompetencia() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (requisicao: RequisicaoFechamentoCompetencia | null) =>
      fecharCompetencia(requisicao),
    onSuccess: () => invalidarEscritas(queryClient),
  })
}
