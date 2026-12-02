import { ConfiguracoesPage } from '@/features/configuracoes/ConfiguracoesPage'

/**
 * Composição da rota `/configuracoes`.
 *
 * A tela é somente leitura e não depende da competência selecionada, então não
 * consome `useCompetencia`.
 */
export function ConfiguracoesRoute() {
  return <ConfiguracoesPage />
}
