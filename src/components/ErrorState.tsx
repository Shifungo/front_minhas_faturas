import { AlertTriangleIcon, RotateCcwIcon } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { isApiError, problemDetailText } from '@/lib/problem-details'
import { cn } from '@/lib/utils'

interface ErrorStateProps {
  readonly erro: unknown
  readonly titulo?: string
  readonly aoTentarNovamente?: () => void
  readonly className?: string
}

/**
 * Falha de leitura de tela.
 *
 * Usado para 5xx, 503 e falhas de rede. Erros de contrato mais específicos
 * (400, 403, 422) são exibidos pela própria tela, com o `detail` da API.
 */
export function ErrorState({ erro, titulo, aoTentarNovamente, className }: ErrorStateProps) {
  const descricao = isApiError(erro) ? problemDetailText(erro) : 'Não foi possível falar com a API.'
  const traceId = isApiError(erro) ? erro.traceId : null

  return (
    <div className={cn('space-y-3', className)} data-testid="error-state">
      <Alert variant="destructive">
        <AlertTriangleIcon aria-hidden="true" />
        <AlertTitle>{titulo ?? 'Não foi possível carregar os dados'}</AlertTitle>
        <AlertDescription>
          <p>{descricao}</p>
          {traceId ? (
            <p className="mt-1 font-mono text-xs break-all opacity-80">traceId: {traceId}</p>
          ) : null}
        </AlertDescription>
      </Alert>
      {aoTentarNovamente ? (
        <Button type="button" variant="outline" size="sm" onClick={aoTentarNovamente}>
          <RotateCcwIcon aria-hidden="true" />
          Tentar novamente
        </Button>
      ) : null}
    </div>
  )
}
