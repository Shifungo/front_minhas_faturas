import { useSearchParams } from 'react-router-dom'
import { useCompetencia } from '@/app/CompetenciaProvider'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ComprasPage } from '@/features/compras/ComprasPage'
import { LancamentosPage } from '@/features/lancamentos/LancamentosPage'
import { formatCompetencia } from '@/lib/competencia'

type AbaLancamentos = 'lancamentos' | 'compras'

const PARAM_ABA = 'aba'

/**
 * Composição da rota `/lancamentos`.
 *
 * Unifica os lançamentos manuais diários e o cadastro/consulta de compras
 * parceladas em abas sincronizadas via `?aba=lancamentos|compras`.
 */
export function LancamentosRoute() {
  const { competencia } = useCompetencia()
  const [searchParams, setSearchParams] = useSearchParams()

  const abaParam = searchParams.get(PARAM_ABA)
  const abaAtiva: AbaLancamentos = abaParam === 'compras' ? 'compras' : 'lancamentos'

  function trocarAba(valor: unknown) {
    if (valor !== 'lancamentos' && valor !== 'compras') {
      return
    }

    setSearchParams(
      (atuais) => {
        const copia = new URLSearchParams(atuais)
        if (valor === 'lancamentos') {
          copia.delete(PARAM_ABA)
        } else {
          copia.set(PARAM_ABA, valor)
        }
        return copia
      },
      { replace: true },
    )
  }

  const competenciaExibida =
    competencia === null ? 'todas as competências' : formatCompetencia(competencia)

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Lançamentos e compras</h1>
        <p className="text-sm text-muted-foreground">
          Registre gastos manuais do dia a dia e compras parceladas para {competenciaExibida}.
        </p>
      </header>

      <Tabs value={abaAtiva} onValueChange={trocarAba} className="space-y-4">
        <TabsList>
          <TabsTrigger value="lancamentos">Lançamentos rápidos</TabsTrigger>
          <TabsTrigger value="compras">Compras parceladas</TabsTrigger>
        </TabsList>

        <TabsContent value="lancamentos">
          <LancamentosPage competencia={competencia} embutida />
        </TabsContent>

        <TabsContent value="compras">
          <ComprasPage competencia={competencia} embutida />
        </TabsContent>
      </Tabs>
    </section>
  )
}
