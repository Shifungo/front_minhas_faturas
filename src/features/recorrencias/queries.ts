import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/api/query-keys'
import {
  justificarRecorrenciaMes,
  listarTransacoesSemRecorrenciaMes,
  obterResumoRecorrenciasMes,
  vincularTransacaoMes,
  type RequisicaoJustificarRecorrencia,
} from '@/features/recorrencias/api'

export function useResumoRecorrenciasMes(
  competencia: string | null,
  titularId: string | null = null,
) {
  return useQuery({
    queryKey: queryKeys.recorrenciasResumoMes(competencia ?? 'atual', titularId),
    queryFn: () => obterResumoRecorrenciasMes(competencia, titularId),
  })
}

export function useTransacoesCandidatasMes(
  competencia: string | null,
  contaId: string | null,
) {
  return useQuery({
    queryKey: ['recorrencias', 'candidatas-mes', competencia ?? '', contaId ?? ''] as const,
    queryFn: () => listarTransacoesSemRecorrenciaMes(competencia!, contaId!),
    enabled: competencia !== null && competencia !== '' && contaId !== null && contaId !== '',
  })
}

export function useJustificarRecorrenciaMes() {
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
    }) => justificarRecorrenciaMes(recorrenciaId, competencia, requisicao),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.recorrenciasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.fluxoCaixaTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
      ])
    },
  })
}

export function useVincularTransacaoMes() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ recorrenciaId, transacaoId }: { recorrenciaId: string; transacaoId: string }) =>
      vincularTransacaoMes(recorrenciaId, transacaoId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.recorrenciasTodas() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.transacoesTodos() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.alertasTodos() }),
      ])
    },
  })
}
