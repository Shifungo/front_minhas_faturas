import { IngestaoPage } from '@/features/ingestao/IngestaoPage'
import { useCompetencia } from '@/app/CompetenciaProvider'

/**
 * Composição da rota `/ingestao`.
 *
 * Fica em `app/` porque a feature não pode importar o provider da shell
 * (`docs/08-frontend.md` §6, regra 1): a competência entra na página como prop.
 */
export function IngestaoRoute() {
  const { competencia } = useCompetencia()

  return <IngestaoPage competencia={competencia} />
}
