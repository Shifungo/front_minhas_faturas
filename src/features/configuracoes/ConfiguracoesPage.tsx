import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CategoriasTab } from '@/features/configuracoes/CategoriasTab'
import { ContasTab } from '@/features/configuracoes/ContasTab'
import { PlanejamentoTab } from '@/features/configuracoes/PlanejamentoTab'
import { RegrasTab } from '@/features/configuracoes/RegrasTab'

/**
 * Configurações e cadastros (`docs/04-api.md` §4.8 e `docs/05-roadmap.md` Fase 8A).
 *
 * Permite gerir contas, categorias, regras determinísticas e cadastros de
 * planejamento (recorrentes, previstos, orçamentos e metas) diretamente sobre
 * a API.
 */
export function ConfiguracoesPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Configurações</h1>
        <p className="text-sm text-muted-foreground">
          Gerencie contas, categorias, regras de classificação e cadastros de planejamento.
        </p>
      </header>

      <Tabs defaultValue="contas" className="space-y-4">
        <TabsList>
          <TabsTrigger value="contas">Contas</TabsTrigger>
          <TabsTrigger value="categorias">Categorias</TabsTrigger>
          <TabsTrigger value="regras">Regras</TabsTrigger>
          <TabsTrigger value="planejamento">Planejamento</TabsTrigger>
        </TabsList>

        <TabsContent value="contas">
          <ContasTab />
        </TabsContent>

        <TabsContent value="categorias">
          <CategoriasTab />
        </TabsContent>

        <TabsContent value="regras">
          <RegrasTab />
        </TabsContent>

        <TabsContent value="planejamento">
          <PlanejamentoTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
