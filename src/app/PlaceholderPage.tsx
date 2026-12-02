import { ConstructionIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface PlaceholderPageProps {
  readonly titulo: string
  readonly etapa: string
  readonly descricao: string
}

/**
 * Página provisória das etapas ainda não implementadas do roteiro
 * (`docs/05-roadmap.md` §9, entregas 3–9).
 *
 * Cada rota da navegação já existe para que o shell seja navegável desde a F2;
 * as telas reais substituem este placeholder etapa por etapa.
 */
export function PlaceholderPage({ titulo, etapa, descricao }: PlaceholderPageProps) {
  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        <p className="text-sm text-muted-foreground">{descricao}</p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ConstructionIcon aria-hidden="true" className="size-4" />
            Etapa {etapa} do roteiro
          </CardTitle>
          <CardDescription>
            Tela em construção. Esta rota já está protegida pelo shell autenticado e herda a
            competência selecionada na barra superior.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Badge variant="outline">{etapa}</Badge>
        </CardContent>
      </Card>
    </section>
  )
}
