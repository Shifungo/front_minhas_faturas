import { ArquivosTable } from '@/features/ingestao/ArquivosTable'
import { CoberturaPanel } from '@/features/ingestao/CoberturaPanel'
import { DocumentosPanel } from '@/features/ingestao/DocumentosPanel'
import { UploadCard } from '@/features/ingestao/UploadCard'
import { formatCompetencia } from '@/lib/competencia'

interface IngestaoPageProps {
  /** Competência `AAAA-MM` ativa, ou `null` para a API decidir. */
  readonly competencia: string | null
}

/**
 * Tela de ingestão (`docs/08-frontend.md` §7).
 *
 * Reúne o envio direto ao storage, a cobertura do mês e o histórico de
 * arquivos com acompanhamento de processamento. A página só compõe os blocos;
 * competência vem de fora para que a feature não conheça o provider da shell.
 */
export function IngestaoPage({ competencia }: IngestaoPageProps) {
  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Ingestão</h1>
        <p className="text-sm text-muted-foreground">
          Envie faturas e extratos e acompanhe a cobertura do mês. Competência ativa:{' '}
          <strong className="font-medium text-foreground">
            {competencia === null ? 'automática (decidida pela API)' : formatCompetencia(competencia)}
          </strong>
          .
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <UploadCard competencia={competencia} />
        <CoberturaPanel competencia={competencia} />
      </div>

      <DocumentosPanel competencia={competencia} />

      <ArquivosTable competencia={competencia} />
    </section>
  )
}
