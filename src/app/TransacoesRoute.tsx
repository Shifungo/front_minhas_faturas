import { TransacoesPage } from '@/features/transacoes/TransacoesPage'
import { useCompetencia } from '@/app/CompetenciaProvider'

/**
 * Composição da rota `/transacoes`.
 *
 * A competência vem do provider da shell e entra como prop: a feature não pode
 * importar `app/` (`docs/08-frontend.md` §6, regra 1).
 */
export function TransacoesRoute() {
  const { competencia } = useCompetencia()

  return <TransacoesPage competencia={competencia} />
}
