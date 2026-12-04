import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PARAM_COMPETENCIA, useCompetencia } from '@/app/CompetenciaProvider'
import { deslocarCompetencia } from '@/lib/competencia'
import { cn } from '@/lib/utils'

/**
 * Seletor de competência (`AAAA-MM`).
 *
 * Usa o input nativo `type="month"`: o navegador entrega o calendário e o
 * cliente não faz nenhuma aritmética de data/competência corrente — apenas
 * desloca uma competência já selecionada com os botões `←` e `→` ou
 * transporta o valor para a URL (`?competencia=`) e para o `localStorage`.
 */
export function CompetenciaPicker({ className }: { className?: string }) {
  const { competencia, definirCompetencia } = useCompetencia()

  const mesAnterior = competencia === null ? null : deslocarCompetencia(competencia, -1)
  const proximoMes = competencia === null ? null : deslocarCompetencia(competencia, 1)

  return (
    <div className={cn('flex items-end gap-1.5', className)}>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label="Mês anterior"
        title="Mês anterior"
        disabled={mesAnterior === null}
        onClick={() => {
          if (mesAnterior !== null) {
            definirCompetencia(mesAnterior)
          }
        }}
      >
        <ChevronLeftIcon aria-hidden="true" />
      </Button>
      <div className="space-y-1">
        <Label htmlFor="competencia" className="text-xs text-muted-foreground">
          Competência
        </Label>
        <div className="relative">
          <CalendarIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="competencia"
            type="month"
            value={competencia ?? ''}
            aria-describedby="competencia-ajuda"
            className="w-40 pl-8"
            onChange={(evento) => {
              const valor = evento.target.value
              definirCompetencia(valor === '' ? null : valor)
            }}
          />
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label="Próximo mês"
        title="Próximo mês"
        disabled={proximoMes === null}
        onClick={() => {
          if (proximoMes !== null) {
            definirCompetencia(proximoMes)
          }
        }}
      >
        <ChevronRightIcon aria-hidden="true" />
      </Button>
      {competencia !== null ? (
        <Button type="button" variant="ghost" size="sm" onClick={() => definirCompetencia(null)}>
          Automática
        </Button>
      ) : null}
      <p id="competencia-ajuda" className="sr-only">
        Sem competência escolhida, a API decide o mês efetivo. Com uma competência escolhida, a URL
        passa a carregar <code>{PARAM_COMPETENCIA}=AAAA-MM</code>.
      </p>
    </div>
  )
}
