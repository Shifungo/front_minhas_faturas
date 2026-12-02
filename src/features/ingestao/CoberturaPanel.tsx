import { AlertCircleIcon, CheckCircle2Icon, FileWarningIcon } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import type { ContaCobertura } from '@/features/ingestao/api'
import { useCobertura, useDispensarDocumento } from '@/features/ingestao/queries'
import { formatCompetencia } from '@/lib/competencia'
import { formatarPercentual } from '@/lib/formatos'
import { isApiError, problemDetailText } from '@/lib/problem-details'

interface CoberturaPanelProps {
  /** Competência `AAAA-MM` ativa, ou `null` para a API decidir. */
  readonly competencia: string | null
}

/**
 * Cobertura de documentos da competência (`GET /api/ingestao/cobertura`).
 *
 * O percentual exibido é exatamente o `cobertura` devolvido pela API — a tela
 * não divide recebidos por esperados (§6, regra 5). As listas servem só para
 * nomear as contas e oferecer a dispensa de um documento que não virá.
 */
export function CoberturaPanel({ competencia }: CoberturaPanelProps) {
  const consulta = useCobertura(competencia)
  const dispensa = useDispensarDocumento(competencia)
  const [contaParaDispensar, setContaParaDispensar] = useState<ContaCobertura | null>(null)
  const [motivo, setMotivo] = useState('')

  if (consulta.isPending) {
    return <Skeleton className="h-64 w-full" />
  }

  if (consulta.isError) {
    return (
      <ErrorState
        titulo="Não foi possível carregar a cobertura"
        erro={consulta.error}
        aoTentarNovamente={() => void consulta.refetch()}
      />
    )
  }

  const cobertura = consulta.data
  const competenciaExibida = formatCompetencia(cobertura.competencia)
  const semContasEsperadas = cobertura.esperados.length === 0

  function fecharDialogo() {
    setContaParaDispensar(null)
    setMotivo('')
  }

  function confirmarDispensa() {
    if (contaParaDispensar === null) {
      return
    }

    const motivoNormalizado = motivo.trim()

    dispensa.mutate(
      {
        contaId: contaParaDispensar.contaId,
        competencia: cobertura.competencia,
        motivo: motivoNormalizado === '' ? null : motivoNormalizado,
      },
      { onSuccess: fecharDialogo },
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Cobertura do mês</CardTitle>
        <CardDescription>
          Documentos esperados para {competenciaExibida} e o que já chegou. O percentual é o valor
          devolvido pela API; a tela não recalcula cobertura.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {semContasEsperadas ? (
          <EmptyState
            titulo="Nenhuma conta monitorada"
            descricao="A API não espera documentos para esta competência. Cadastre contas para acompanhar a cobertura."
            icone={<FileWarningIcon className="size-8" />}
          />
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <p
                className="text-3xl font-semibold tracking-tight"
                data-testid="cobertura-percentual"
              >
                {formatarPercentual(cobertura.cobertura)}
              </p>
              <Badge variant="secondary">{competenciaExibida}</Badge>
            </div>

            {cobertura.faltantes.length === 0 ? (
              <Alert>
                <CheckCircle2Icon aria-hidden="true" />
                <AlertTitle>Documentação completa</AlertTitle>
                <AlertDescription>
                  Todas as contas esperadas têm documento recebido nesta competência.
                </AlertDescription>
              </Alert>
            ) : (
              <Alert variant="destructive">
                <AlertCircleIcon aria-hidden="true" />
                <AlertTitle>
                  {cobertura.faltantes.length}{' '}
                  {cobertura.faltantes.length === 1
                    ? 'documento pendente'
                    : 'documentos pendentes'}
                </AlertTitle>
                <AlertDescription>
                  Envie o arquivo da conta ou registre a dispensa quando o documento não existir.
                </AlertDescription>
              </Alert>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <section aria-labelledby="cobertura-recebidos" className="space-y-2">
                <h3 id="cobertura-recebidos" className="text-sm font-medium">
                  Recebidos
                </h3>
                {cobertura.recebidos.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum documento recebido.</p>
                ) : (
                  <ul className="space-y-1">
                    {cobertura.recebidos.map((conta) => (
                      <li key={conta.contaId} className="flex items-center gap-2 text-sm">
                        <CheckCircle2Icon
                          aria-hidden="true"
                          className="size-4 text-emerald-600 dark:text-emerald-400"
                        />
                        <span>{conta.nome}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section aria-labelledby="cobertura-faltantes" className="space-y-2">
                <h3 id="cobertura-faltantes" className="text-sm font-medium">
                  Faltantes
                </h3>
                {cobertura.faltantes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nada pendente.</p>
                ) : (
                  <ul className="space-y-1">
                    {cobertura.faltantes.map((conta) => {
                      const dispensandoEstaConta =
                        dispensa.isPending &&
                        dispensa.variables?.contaId === conta.contaId

                      return (
                        <li
                          key={conta.contaId}
                          className="flex items-center justify-between gap-2 text-sm"
                        >
                          <span className="flex items-center gap-2">
                            <FileWarningIcon
                              aria-hidden="true"
                              className="size-4 text-amber-600 dark:text-amber-400"
                            />
                            {conta.nome}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            disabled={dispensa.isPending}
                            onClick={() => {
                              dispensa.reset()
                              setContaParaDispensar(conta)
                            }}
                          >
                            {dispensandoEstaConta ? 'Dispensando…' : 'Dispensar'}
                          </Button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            </div>

            {dispensa.isError ? (
              <Alert variant="destructive">
                <AlertCircleIcon aria-hidden="true" />
                <AlertTitle>Não foi possível dispensar o documento</AlertTitle>
                <AlertDescription>
                  <p>{isApiError(dispensa.error) ? problemDetailText(dispensa.error) : 'Tente novamente.'}</p>
                </AlertDescription>
              </Alert>
            ) : null}
          </>
        )}
      </CardContent>

      <Dialog
        open={contaParaDispensar !== null}
        onOpenChange={(aberto) => {
          if (!aberto) {
            fecharDialogo()
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dispensar documento</DialogTitle>
            <DialogDescription>
              {contaParaDispensar === null
                ? 'Registre por que o documento não será enviado.'
                : `Registre por que ${contaParaDispensar.nome} não será enviado em ${competenciaExibida}.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="motivo-dispensa">Motivo (opcional)</Label>
            <Textarea
              id="motivo-dispensa"
              value={motivo}
              placeholder="Ex.: conta sem movimentação neste mês"
              onChange={(evento) => setMotivo(evento.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={fecharDialogo}>
              Cancelar
            </Button>
            <Button type="button" onClick={confirmarDispensa} disabled={dispensa.isPending}>
              {dispensa.isPending ? 'Dispensando…' : 'Confirmar dispensa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
