import { ConciliacaoPage } from '@/features/conciliacao/ConciliacaoPage'
import { useCompetencia } from '@/app/CompetenciaProvider'

/**
 * Composição da rota `/conciliacao`.
 *
 * Idem `/revisao`: a competência da URL chega à página como prop
 * (`docs/08-frontend.md` §6, regra 1 e §7).
 */
export function ConciliacaoRoute() {
  const { competencia } = useCompetencia()

  return <ConciliacaoPage competencia={competencia} />
}
