import { useState } from 'react'
import { MoneyText } from '@/components/MoneyText'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { CategoriaCatalogo } from '@/lib/api/catalogo'
import { formatCompetencia } from '@/lib/competencia'
import { formatarData, formatarPercentual } from '@/lib/formatos'
import type { RequisicaoCorrecaoRevisao, TransacaoEmRevisao } from '@/features/revisao/api'
import { descreverMotivos } from '@/features/revisao/motivos'

interface ItemRevisaoCardProps {
  readonly item: TransacaoEmRevisao
  /** Categorias do catálogo, usadas no diálogo de correção. */
  readonly categorias: readonly CategoriaCatalogo[]
  readonly aprovando: boolean
  readonly corrigindo: boolean
  readonly aoAprovar: () => void
  readonly aoCorrigir: (requisicao: RequisicaoCorrecaoRevisao) => void
}

/**
 * Um lançamento pendente da fila de revisão.
 *
 * O card só coleta a decisão; quem envia é a página, porque aprovar ou corrigir
 * tira o item da fila e desmonta este componente — a confirmação precisa
 * sobreviver aqui. O resultado exibido vem sempre da resposta da API.
 */
export function ItemRevisaoCard({
  item,
  categorias,
  aprovando,
  corrigindo,
  aoAprovar,
  aoCorrigir,
}: ItemRevisaoCardProps) {
  const [dialogoAberto, setDialogoAberto] = useState(false)
  const [categoriaId, setCategoriaId] = useState(item.categoriaId)
  const [nomeExibicao, setNomeExibicao] = useState(item.nomeExibicao ?? item.estabelecimento)
  const [aplicarFuturas, setAplicarFuturas] = useState(true)
  const [escopoGlobal, setEscopoGlobal] = useState(false)
  const [aplicarAnteriores, setAplicarAnteriores] = useState(false)

  const motivos = descreverMotivos(item)
  const ocupado = aprovando || corrigindo
  const idCampoCategoria = `correcao-categoria-${item.id}`
  const idCampoEstabelecimento = `correcao-estabelecimento-${item.id}`
  const nomePrincipal = item.nomeExibicao ?? item.estabelecimento

  function fecharDialogo() {
    setDialogoAberto(false)
  }

  function confirmarCorrecao() {
    const texto = nomeExibicao.trim()

    aoCorrigir({
      categoriaId,
      estabelecimento: texto === '' ? null : texto,
      nomeExibicao: texto === '' ? null : texto,
      aplicarFuturas,
      escopoGlobal,
      aplicarAnteriores,
    })
    fecharDialogo()
  }

  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base">{nomePrincipal}</CardTitle>
            {item.nomeExibicao !== null &&
            item.nomeExibicao !== undefined &&
            item.nomeExibicao !== item.estabelecimento ? (
              <p className="text-xs text-muted-foreground">Original: {item.estabelecimento}</p>
            ) : null}
            <CardDescription>
              {formatarData(item.dataCompra)} · {formatCompetencia(item.competencia)}
              {item.parcelaAtual === null ? '' : ` · Parcela ${String(item.parcelaAtual)}`}
            </CardDescription>
          </div>
          <MoneyText value={Number(item.valor)} className="text-base font-semibold" />
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Categoria sugerida:</span>
          <span className="font-medium">{item.nomeCategoria ?? 'não definida'}</span>
          {item.confianca === null ? null : (
            <Badge variant="secondary">Confiança {formatarPercentual(item.confianca)}</Badge>
          )}
        </div>

        {motivos.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Motivos da revisão">
            {motivos.map((motivo) => (
              <li key={motivo}>
                <Badge variant="outline">{motivo}</Badge>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" disabled={ocupado} onClick={aoAprovar}>
            {aprovando ? 'Aprovando…' : 'Aprovar'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={ocupado}
            onClick={() => setDialogoAberto(true)}
          >
            Corrigir
          </Button>
        </div>
      </CardContent>

      <Dialog
        open={dialogoAberto}
        onOpenChange={(aberto) => {
          if (!aberto) {
            fecharDialogo()
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Corrigir lançamento</DialogTitle>
            <DialogDescription>
              Escolha a categoria correta de {item.estabelecimento}. A API cria uma regra manual
              para o estabelecimento e o lançamento sai da fila.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={idCampoCategoria}>Categoria</Label>
              <select
                id={idCampoCategoria}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                value={categoriaId}
                onChange={(evento) => setCategoriaId(evento.target.value)}
              >
                {categorias.some((categoria) => categoria.id === categoriaId) ? null : (
                  <option value={categoriaId}>{item.nomeCategoria ?? 'Selecione…'}</option>
                )}
                {categorias.map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>
                    {categoria.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor={idCampoEstabelecimento}>Nome de exibição</Label>
              <Input
                id={idCampoEstabelecimento}
                value={nomeExibicao}
                placeholder="Ex.: Padaria Pão Quente"
                onChange={(evento) => setNomeExibicao(evento.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Termo original na fatura (usado no match exato): <code>{item.estabelecimento}</code>
              </p>
            </div>

            <div className="space-y-2 rounded-lg border p-3 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={aplicarFuturas}
                  onChange={(evento) => setAplicarFuturas(evento.target.checked)}
                />
                <span>Aplicar a futuras transações deste estabelecimento</span>
              </label>

              {aplicarFuturas ? (
                <div className="pl-6">
                  <Label htmlFor={`correcao-escopo-${item.id}`} className="text-xs">
                    Escopo da regra
                  </Label>
                  <select
                    id={`correcao-escopo-${item.id}`}
                    className="mt-1 h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground"
                    value={escopoGlobal ? 'global' : 'conta'}
                    onChange={(evento) => setEscopoGlobal(evento.target.value === 'global')}
                  >
                    <option value="conta">Somente esta conta</option>
                    <option value="global">Todas as contas</option>
                  </select>
                </div>
              ) : null}

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={aplicarAnteriores}
                  onChange={(evento) => setAplicarAnteriores(evento.target.checked)}
                />
                <span>Aplicar também às transações já importadas</span>
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={fecharDialogo}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={confirmarCorrecao}
              disabled={corrigindo || categoriaId.trim() === ''}
            >
              {corrigindo ? 'Corrigindo…' : 'Confirmar correção'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
