import { AlertasPage } from '@/features/alertas/AlertasPage'
import { useCompetencia } from '@/app/CompetenciaProvider'

/**
 * Composição da rota `/alertas`.
 *
 * A competência vem do provider da shell e entra como prop: a feature não pode
 * importar `app/` (`docs/08-frontend.md` §6, regra 1).
 */
export function AlertasRoute() {
  const { competencia } = useCompetencia()

  return <AlertasPage competencia={competencia} />
}
