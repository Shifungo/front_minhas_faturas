import { RevisaoPage } from '@/features/revisao/RevisaoPage'
import { useCompetencia } from '@/app/CompetenciaProvider'

/**
 * Composição da rota `/revisao`.
 *
 * Fica em `app/` porque a feature não pode importar o provider da shell
 * (`docs/08-frontend.md` §6, regra 1): a competência entra na página como prop.
 */
export function RevisaoRoute() {
  const { competencia } = useCompetencia()

  return <RevisaoPage competencia={competencia} />
}
