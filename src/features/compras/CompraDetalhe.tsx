import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'
import { MoneyText } from '@/components/MoneyText'
import { StatusBadge } from '@/components/StatusBadge'
import { formatCompetencia } from '@/lib/competencia'
import { formatarData } from '@/lib/formatos'
import type { CompraResposta } from '@/features/compras/api'

type ParcelaCompra = CompraResposta['parcelas'][number]

const COLUNAS_PARCELAS: readonly ColunaDataTable<ParcelaCompra>[] = [
  {
    id: 'numero',
    cabecalho: 'Parcela',
    ordenarPor: (parcela) => Number(parcela.numero),
    celula: (parcela) => Number(parcela.numero),
  },
  {
    id: 'competencia',
    cabecalho: 'Competência',
    ordenarPor: (parcela) => parcela.competencia,
    celula: (parcela) => formatCompetencia(parcela.competencia),
  },
  {
    id: 'valorPrevisto',
    cabecalho: 'Valor previsto',
    alinhamento: 'right',
    ordenarPor: (parcela) => Number(parcela.valorPrevisto),
    celula: (parcela) => <MoneyText value={Number(parcela.valorPrevisto)} />,
  },
  {
    id: 'status',
    cabecalho: 'Status',
    ordenarPor: (parcela) => parcela.status,
    celula: (parcela) => <StatusBadge status={parcela.status} />,
  },
]

interface CompraDetalheProps {
  readonly compra: CompraResposta
}

/**
 * Compra e parcelas como a API devolveu.
 *
 * Não há cálculo de parcela aqui: `valorParcela`, `valorPrevisto` e a
 * competência de cada parcela vieram prontos do backend (§9, regra 2).
 */
export function CompraDetalhe({ compra }: CompraDetalheProps) {
  return (
    <Card data-testid="compra-detalhe">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>{compra.estabelecimento}</CardTitle>
            <CardDescription>
              Compra de {formatarData(compra.dataCompra)} ·{' '}
              {Number(compra.totalParcelas)} parcelas
            </CardDescription>
          </div>
          <StatusBadge status={compra.status} />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Valor total</dt>
            <dd>
              <MoneyText value={Number(compra.valorTotal)} />
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Valor da parcela</dt>
            <dd>
              <MoneyText value={Number(compra.valorParcela)} />
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Primeira parcela</dt>
            <dd>{formatCompetencia(compra.competenciaPrimeiraParcela)}</dd>
          </div>
        </dl>

        <DataTable
          dados={compra.parcelas}
          colunas={COLUNAS_PARCELAS}
          chaveLinha={(parcela) => parcela.id}
          legenda="Parcelas geradas para a compra"
        />

        <p className="text-xs text-muted-foreground">
          Identificador da compra: <code>{compra.id}</code>
        </p>
      </CardContent>
    </Card>
  )
}
