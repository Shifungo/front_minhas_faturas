import { ConsultorPage } from '@/features/consultor/ConsultorPage'
import { useCompetencia } from '@/app/CompetenciaProvider'

/**
 * Composição da rota `/consultor`.
 *
 * A competência vem do provider da shell e entra como prop: a feature não pode
 * importar `app/` (`docs/08-frontend.md` §6, regra 1).
 */
export function ConsultorRoute() {
  const { competencia } = useCompetencia()

  return <ConsultorPage competencia={competencia} />
}
