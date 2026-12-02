import { InboxIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  readonly titulo: string
  readonly descricao?: string
  readonly icone?: ReactNode
  readonly acao?: ReactNode
  readonly className?: string
}

/**
 * Estado vazio padrão das listas mensais.
 *
 * Usado quando a API responde 404 ou devolve uma coleção vazia — ausência de
 * dado nunca é tratada como erro (`docs/08-frontend.md` §5.3).
 */
export function EmptyState({ titulo, descricao, icone, acao, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center',
        className,
      )}
      data-testid="empty-state"
    >
      <span className="text-muted-foreground" aria-hidden="true">
        {icone ?? <InboxIcon className="size-8" />}
      </span>
      <p className="font-medium">{titulo}</p>
      {descricao ? <p className="max-w-md text-sm text-muted-foreground">{descricao}</p> : null}
      {acao ? <div className="pt-2">{acao}</div> : null}
    </div>
  )
}
