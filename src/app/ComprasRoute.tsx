import { ComprasPage } from '@/features/compras/ComprasPage'
import { useCompetencia } from '@/app/CompetenciaProvider'

/**
 * Composição da rota `/compras`.
 *
 * A competência vem do provider da shell e entra como prop: a feature não pode
 * importar `app/` (`docs/08-frontend.md` §6, regra 1).
 */
export function ComprasRoute() {
  const { competencia } = useCompetencia()

  return <ComprasPage competencia={competencia} />
}
