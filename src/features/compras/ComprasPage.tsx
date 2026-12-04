import { useState, type FormEvent } from 'react'
import { AlertTriangleIcon, CheckCircle2Icon, SearchIcon } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ErrorState'
import { formatCompetencia } from '@/lib/competencia'
import { isApiError, problemDetailText } from '@/lib/problem-details'
import { CompraDetalhe } from '@/features/compras/CompraDetalhe'
import { CompraForm } from '@/features/compras/CompraForm'
import type { CompraResposta, RequisicaoCompra } from '@/features/compras/api'
import {
  useCatalogoDaCompra,
  useCompra,
  useCriarCompra,
} from '@/features/compras/queries'

interface ComprasPageProps {
  readonly competencia: string | null
  readonly embutida?: boolean
}

/**
 * Compras parceladas (`docs/08-frontend.md` §7).
 *
 * Registra a compra (`POST /api/compras`) e consulta uma compra pelo id
 * (`GET /api/compras/{id}`). O parcelamento exibido é sempre o que a API
 * gerou.
 */
export function ComprasPage({ competencia, embutida = false }: ComprasPageProps) {
  const [idConsulta, setIdConsulta] = useState('')
  const [criada, setCriada] = useState<CompraResposta | null>(null)
  const [mensagem, setMensagem] = useState<string | null>(null)

  const catalogo = useCatalogoDaCompra()
  const criar = useCriarCompra()
  const consulta = useCompra(idConsulta.trim() === '' ? null : idConsulta.trim())

  const contas = catalogo.data?.contas ?? []
  const categorias = catalogo.data?.categorias ?? []
  const titulares = catalogo.data?.titulares ?? []

  function registrar(requisicao: RequisicaoCompra) {
    setMensagem(null)
    criar.mutate(requisicao, {
      onSuccess: (compra) => {
        setIdConsulta('')
        setCriada(compra)
        setMensagem(
          `Compra registrada com ${Number(compra.totalParcelas)} parcelas geradas pela API.`,
        )
      },
    })
  }

  function consultar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setMensagem(null)
    setCriada(null)
  }

  function renderizarDetalhe() {
    if (idConsulta.trim() !== '') {
      if (consulta.isPending) {
        return <Skeleton className="h-32 w-full" />
      }

      if (consulta.isError) {
        return <ErrorState erro={consulta.error} aoTentarNovamente={() => void consulta.refetch()} />
      }

      if (consulta.data !== undefined) {
        return <CompraDetalhe compra={consulta.data} />
      }

      return (
        <p className="text-sm text-muted-foreground">
          Nenhuma compra com o identificador informado.
        </p>
      )
    }

    if (criada !== null) {
      return <CompraDetalhe compra={criada} />
    }

    return (
      <p className="text-sm text-muted-foreground">
        Registre uma compra acima ou consulte uma compra já existente pelo identificador.
      </p>
    )
  }

  const competenciaExibida =
    competencia === null ? 'a competência atual' : formatCompetencia(competencia)

  return (
    <div className="space-y-6">
      {embutida ? null : (
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold">Compras</h1>
          <p className="text-sm text-muted-foreground">
            Compras parceladas e o impacto de cada parcela nas competências futuras. A primeira
            parcela usa {competenciaExibida} como sugestão de competência.
          </p>
        </header>
      )}

      {mensagem ? (
        <Alert>
          <CheckCircle2Icon aria-hidden="true" />
          <AlertTitle>Compra registrada</AlertTitle>
          <AlertDescription>{mensagem}</AlertDescription>
        </Alert>
      ) : null}

      {criar.isError ? (
        <Alert variant="destructive" data-testid="compra-erro">
          <AlertTriangleIcon aria-hidden="true" />
          <AlertTitle>Não foi possível registrar a compra</AlertTitle>
          <AlertDescription>
            {isApiError(criar.error) ? problemDetailText(criar.error) : 'Tente novamente.'}
          </AlertDescription>
        </Alert>
      ) : null}

      {catalogo.isError ? (
        <Alert variant="destructive">
          <AlertTriangleIcon aria-hidden="true" />
          <AlertTitle>Catálogo indisponível</AlertTitle>
          <AlertDescription>
            {isApiError(catalogo.error) ? problemDetailText(catalogo.error) : 'Tente novamente.'}
          </AlertDescription>
        </Alert>
      ) : null}

      <CompraForm
        key={contas.length > 0 ? 'catalogo-pronto' : 'catalogo-vazio'}
        contas={contas}
        categorias={categorias}
        titulares={titulares}
        competencia={competencia}
        enviando={criar.isPending}
        aoEnviar={registrar}
      />

      <section className="space-y-3">
        <form className="flex flex-wrap items-end gap-3" onSubmit={consultar}>
          <div className="flex-1 space-y-1.5 sm:max-w-md">
            <Label htmlFor="compra-busca">Consultar compra pelo identificador</Label>
            <Input
              id="compra-busca"
              type="text"
              value={idConsulta}
              onChange={(evento) => setIdConsulta(evento.target.value)}
              placeholder="00000000-0000-0000-0000-000000000000"
            />
          </div>
          <Button type="submit" variant="outline">
            <SearchIcon aria-hidden="true" />
            Consultar
          </Button>
        </form>

        {renderizarDetalhe()}
      </section>
    </div>
  )
}
