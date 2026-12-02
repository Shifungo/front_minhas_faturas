import { FluxoCaixaPage } from '@/features/fluxo-caixa/FluxoCaixaPage'
import { useCompetencia } from '@/app/CompetenciaProvider'

/**
 * Composição da rota `/fluxo-caixa`.
 *
 * A competência vem do provider da shell e entra como prop: a feature não pode
 * importar `app/` (`docs/08-frontend.md` §6, regra 1).
 */
export function FluxoCaixaRoute() {
  const { competencia } = useCompetencia()

  return <FluxoCaixaPage competencia={competencia} />
}
