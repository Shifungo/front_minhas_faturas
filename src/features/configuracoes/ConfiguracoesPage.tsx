import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CategoriasTab } from '@/features/configuracoes/CategoriasTab'
import { ConfiguracaoFinanceiraTab } from '@/features/configuracoes/ConfiguracaoFinanceiraTab'
import { ContasTab } from '@/features/configuracoes/ContasTab'
import { PlanejamentoTab } from '@/features/configuracoes/PlanejamentoTab'
import { RegrasTab } from '@/features/configuracoes/RegrasTab'
import { TitularesTab } from '@/features/configuracoes/TitularesTab'

/**
 * Configurações e cadastros (`docs/04-api.md` §4.8, Fases 8A e 9).
 *
 * Permite gerir titulares, contas, parâmetros financeiros (global e por titular),
 * categorias, regras determinísticas e cadastros de planejamento.
 */
export function ConfiguracoesPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Configurações</h1>
        <p className="text-sm text-muted-foreground">
          Gerencie titulares, contas, parâmetros financeiros, categorias, regras e planejamento.
        </p>
      </header>

      <Tabs defaultValue="contas" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="contas">Contas</TabsTrigger>
          <TabsTrigger value="titulares">Titulares</TabsTrigger>
          <TabsTrigger value="parametros">Parâmetros</TabsTrigger>
          <TabsTrigger value="categorias">Categorias</TabsTrigger>
          <TabsTrigger value="regras">Regras</TabsTrigger>
          <TabsTrigger value="planejamento">Planejamento</TabsTrigger>
        </TabsList>

        <TabsContent value="contas">
          <ContasTab />
        </TabsContent>

        <TabsContent value="titulares">
          <TitularesTab />
        </TabsContent>

        <TabsContent value="parametros">
          <ConfiguracaoFinanceiraTab />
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
