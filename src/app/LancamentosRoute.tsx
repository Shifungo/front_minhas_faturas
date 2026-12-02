import { LancamentosPage } from '@/features/lancamentos/LancamentosPage'
import { useCompetencia } from '@/app/CompetenciaProvider'

/**
 * Composição da rota `/lancamentos`.
 *
 * A competência vem do provider da shell e entra como prop: a feature não pode
 * importar `app/` (`docs/08-frontend.md` §6, regra 1).
 */
export function LancamentosRoute() {
  const { competencia } = useCompetencia()

  return <LancamentosPage competencia={competencia} />
}
