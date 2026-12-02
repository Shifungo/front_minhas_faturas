import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

/**
 * Dados de referência (contas e categorias) usados por várias telas.
 *
 * Fica em `lib/` para que qualquer feature possa consumir sem violar a regra
 * de não importar outra feature (`docs/08-frontend.md` §6, regra 1).
 */

export type Catalogo = components['schemas']['RespostaCatalogo']
export type ContaCatalogo = components['schemas']['ContaCatalogo']
export type CategoriaCatalogo = components['schemas']['CategoriaCatalogo']

export async function obterCatalogo(): Promise<Catalogo> {
  return expectOk(await api.GET('/api/catalogo'))
}
