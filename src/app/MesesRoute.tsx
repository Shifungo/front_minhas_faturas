import { UploadIcon } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useCompetencia } from '@/app/CompetenciaProvider'
import { useTitular } from '@/app/TitularProvider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConciliacaoPage } from '@/features/conciliacao/ConciliacaoPage'
import { ArquivosTable } from '@/features/ingestao/ArquivosTable'
import { CoberturaPanel } from '@/features/ingestao/CoberturaPanel'
import { DocumentosPanel } from '@/features/ingestao/DocumentosPanel'
import { ProgressoMensalStrip } from '@/features/ingestao/ProgressoMensalStrip'
import type { DocumentoResumido } from '@/features/ingestao/api'
import { useCobertura, useDocumentoDetalhe } from '@/features/ingestao/queries'
import { RecorrenciasMesCard } from '@/features/recorrencias/RecorrenciasMesCard'
import { useResumoRecorrenciasMes } from '@/features/recorrencias/queries'
import { RevisaoPage } from '@/features/revisao/RevisaoPage'
import { useFilaRevisao } from '@/features/revisao/queries'
import { TransacoesPage } from '@/features/transacoes/TransacoesPage'
import { formatCompetencia } from '@/lib/competencia'

type AbaMeses = 'documentos' | 'revisao' | 'transacoes' | 'recorrentes' | 'conciliacao' | 'importar'

const ABAS_VALIDAS: ReadonlySet<string> = new Set([
  'documentos',
  'revisao',
  'transacoes',
  'recorrentes',
  'conciliacao',
  'importar',
])

const PARAM_ABA = 'aba'
const PARAM_DOCUMENTO = 'documentoId'

/**
 * Hub unificado "Mês a mês" (`/meses`).
 *
 * Compõe a faixa de progresso mensal com as abas de documentos e cobertura,
 * fila de revisão, transações (com drill-down por documento), conciliação e
 * importação de arquivos — mantendo toda a orquestração em `src/app/` para
 * preservar o isolamento entre features (`docs/08-frontend.md` §6, regra 1).
 */
export function MesesRoute() {
  const { competencia, definirCompetencia } = useCompetencia()
  const { titularId } = useTitular()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const abaParam = searchParams.get(PARAM_ABA)
  const abaAtiva: AbaMeses =
    abaParam !== null && ABAS_VALIDAS.has(abaParam) ? (abaParam as AbaMeses) : 'documentos'

  const documentoId = searchParams.get(PARAM_DOCUMENTO)

  const revisao = useFilaRevisao(competencia)
  const cobertura = useCobertura(competencia)
  const recorrenciasMes = useResumoRecorrenciasMes(competencia, titularId)
  const documentoDetalhe = useDocumentoDetalhe(documentoId)

  const totalRevisao = Number(revisao.data?.total ?? 0)
  const totalFaltantes = cobertura.data?.faltantes.length ?? 0
  const totalPendentesRecorrencias = Number(recorrenciasMes.data?.pendentesJustificativa ?? 0)

  const documentoRotulo = documentoDetalhe.data
    ? `${documentoDetalhe.data.contaNome} · ${documentoDetalhe.data.tipo} (${formatCompetencia(documentoDetalhe.data.competencia)})`
    : null

  function atualizarParametros(proximaAba: AbaMeses, proximoDocumentoId?: string | null) {
    setSearchParams(
      (atuais) => {
        const copia = new URLSearchParams(atuais)
        if (proximaAba === 'documentos') {
          copia.delete(PARAM_ABA)
        } else {
          copia.set(PARAM_ABA, proximaAba)
        }

        if (proximoDocumentoId === undefined) {
          // Mantém o filtro atual quando só troca de aba para transações.
        } else if (proximoDocumentoId === null || proximoDocumentoId === '') {
          copia.delete(PARAM_DOCUMENTO)
        } else {
          copia.set(PARAM_DOCUMENTO, proximoDocumentoId)
        }

        return copia
      },
      { replace: true },
    )
  }

  function trocarAba(valor: unknown) {
    if (typeof valor !== 'string' || !ABAS_VALIDAS.has(valor)) {
      return
    }
    const proxima = valor as AbaMeses
    atualizarParametros(proxima, proxima === 'transacoes' ? undefined : null)
  }

  function selecionarMes(novaCompetencia: string) {
    definirCompetencia(novaCompetencia)
    setSearchParams(
      (atuais) => {
        const copia = new URLSearchParams(atuais)
        copia.delete(PARAM_DOCUMENTO)
        return copia
      },
      { replace: true },
    )
  }

  function abrirTransacoesDoDocumento(documento: DocumentoResumido) {
    atualizarParametros('transacoes', documento.id)
  }

  function limparDocumento() {
    atualizarParametros('transacoes', null)
  }

  const competenciaExibida =
    competencia === null ? 'automática (decidida pela API)' : formatCompetencia(competencia)

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Mês a mês</h1>
          <p className="text-sm text-muted-foreground">
            Acompanhe o progresso mensal, documentos vinculados, revisões e transações. Competência
            ativa: <strong className="font-medium text-foreground">{competenciaExibida}</strong>.
          </p>
        </div>

        <Button
          type="button"
          onClick={() =>
            void navigate(
              competencia === null ? '/ingestao' : `/ingestao?competencia=${competencia}`,
            )
          }
        >
          <UploadIcon aria-hidden="true" />
          Enviar arquivo
        </Button>
      </header>

      <ProgressoMensalStrip
        competenciaAtiva={competencia}
        aoSelecionarCompetencia={selecionarMes}
      />

      <Tabs value={abaAtiva} onValueChange={trocarAba} className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="documentos" className="gap-1.5">
            Documentos
            {totalFaltantes > 0 ? (
              <Badge variant="destructive">{totalFaltantes} faltante(s)</Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="revisao" className="gap-1.5">
            Revisão
            {totalRevisao > 0 ? <Badge variant="secondary">{totalRevisao}</Badge> : null}
          </TabsTrigger>
          <TabsTrigger value="transacoes">Transações</TabsTrigger>
          <TabsTrigger value="recorrentes" className="gap-1.5">
            Recorrentes
            {totalPendentesRecorrencias > 0 ? (
              <Badge variant="destructive">{totalPendentesRecorrencias}</Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="conciliacao">Conciliação</TabsTrigger>
          <TabsTrigger value="importar">Importações</TabsTrigger>
        </TabsList>

        <TabsContent value="documentos" className="space-y-4">
          <CoberturaPanel competencia={competencia} />
          <DocumentosPanel
            competencia={competencia}
            aoVerTransacoes={abrirTransacoesDoDocumento}
          />
        </TabsContent>

        <TabsContent value="revisao">
          <RevisaoPage competencia={competencia} embutida />
        </TabsContent>

        <TabsContent value="transacoes">
          <TransacoesPage
            competencia={competencia}
            documentoId={documentoId}
            documentoRotulo={documentoRotulo}
            aoLimparDocumento={limparDocumento}
            embutida
          />
        </TabsContent>

        <TabsContent value="recorrentes">
          <RecorrenciasMesCard competencia={competencia} titularId={titularId} />
        </TabsContent>

        <TabsContent value="conciliacao">
          <ConciliacaoPage competencia={competencia} embutida />
        </TabsContent>

        <TabsContent value="importar">
          <ArquivosTable competencia={competencia} filtrarPorCompetencia />
        </TabsContent>
      </Tabs>
    </section>
  )
}
