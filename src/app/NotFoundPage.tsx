import { CompassIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function NotFoundPage() {
  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CompassIcon aria-hidden="true" className="size-5" />
            Página não encontrada
          </CardTitle>
          <CardDescription>O endereço acessado não existe neste painel.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" render={<Link to="/" />}>
            Voltar para a visão geral
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}
