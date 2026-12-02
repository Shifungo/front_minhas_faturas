import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { MoneyText } from '@/components/MoneyText'
import { StatusBadge } from '@/components/StatusBadge'
import { formatCompetencia } from '@/lib/competencia'
import { formatarData } from '@/lib/formatos'
import type { CompraResposta } from '@/features/compras/api'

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

        <div className="overflow-x-auto">
          <Table>
            <caption className="sr-only">Parcelas geradas para a compra</caption>
            <TableHeader>
              <TableRow>
                <TableHead>Parcela</TableHead>
                <TableHead>Competência</TableHead>
                <TableHead className="text-right">Valor previsto</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {compra.parcelas.map((parcela) => (
                <TableRow key={parcela.id}>
                  <TableCell>{Number(parcela.numero)}</TableCell>
                  <TableCell>{formatCompetencia(parcela.competencia)}</TableCell>
                  <TableCell className="text-right">
                    <MoneyText value={Number(parcela.valorPrevisto)} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={parcela.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <p className="text-xs text-muted-foreground">
          Identificador da compra: <code>{compra.id}</code>
        </p>
      </CardContent>
    </Card>
  )
}
