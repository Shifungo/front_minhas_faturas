import { UsersIcon } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { useTitular } from '@/app/TitularProvider'
import { useCatalogo } from '@/hooks/useCatalogo'
import { cn } from '@/lib/utils'

const CLASSE_SELECT =
  'h-9 w-44 rounded-md border border-input bg-background pl-8 pr-2.5 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

/**
 * Seletor global de titular no cabeçalho (`AD-10` / Fase 9.3).
 *
 * `""` representa a visão consolidada (`titularId = null`). Alimentado pelo
 * catálogo global (`GET /api/catalogo` → `titulares[]`).
 */
export function TitularPicker({ className }: { className?: string }) {
  const { titularId, definirTitularId } = useTitular()
  const catalogo = useCatalogo()
  const titulares = catalogo.data?.titulares ?? []

  if (titulares.length <= 1) {
    return null
  }

  return (
    <div className={cn('space-y-1', className)}>
      <Label htmlFor="titular-global" className="text-xs text-muted-foreground">
        Titular
      </Label>
      <div className="relative">
        <UsersIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <select
          id="titular-global"
          aria-label="Titular"
          className={CLASSE_SELECT}
          value={titularId ?? ''}
          onChange={(evento) => {
            const valor = evento.target.value
            definirTitularId(valor === '' ? null : valor)
          }}
        >
          <option value="">Todos (consolidado)</option>
          {titulares.map((titular) => (
            <option key={titular.id} value={titular.id}>
              {titular.ehProprio ? `${titular.nome} (Principal)` : titular.nome}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
