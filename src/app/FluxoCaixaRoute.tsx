import { FluxoCaixaPage } from '@/features/fluxo-caixa/FluxoCaixaPage'
import { useCompetencia } from '@/app/CompetenciaProvider'
import { useTitular } from '@/app/TitularProvider'
import { TitularPicker } from '@/app/layout/TitularPicker'

/**
 * Composição da rota `/fluxo-caixa`.
 *
 * Competência e titular vêm dos providers da shell e entram como props: a feature
 * não pode importar `app/` (`docs/08-frontend.md` §6, regra 1).
 */
export function FluxoCaixaRoute() {
  const { competencia } = useCompetencia()
  const { titularId } = useTitular()

  return (
    <FluxoCaixaPage
      competencia={competencia}
      titularId={titularId}
      seletorTitular={<TitularPicker />}
    />
  )
}
