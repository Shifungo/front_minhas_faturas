import type { ReactNode } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface KpiCardProps {
  readonly titulo: string
  /** Valor já formatado pela tela (ex.: `<MoneyText />`). */
  readonly valor: ReactNode
  readonly descricao?: ReactNode
  readonly icone?: ReactNode
  readonly className?: string
}

/**
 * Cartão de indicador usado no painel e nas telas mensais.
 *
 * Não faz conta nenhuma: só apresenta números que vieram da API.
 */
export function KpiCard({ titulo, valor, descricao, icone, className }: KpiCardProps) {
  return (
    <Card className={cn('gap-2', className)}>
      <CardHeader className="gap-1">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{titulo}</CardTitle>
          {icone ? (
            <span className="text-muted-foreground" aria-hidden="true">
              {icone}
            </span>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-1">
        <div className="text-2xl font-semibold tracking-tight">{valor}</div>
        {descricao ? <CardDescription>{descricao}</CardDescription> : null}
      </CardContent>
    </Card>
  )
}
