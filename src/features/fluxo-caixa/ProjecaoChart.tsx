import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState } from '@/components/EmptyState'
import { MoneyText } from '@/components/MoneyText'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCompetencia } from '@/lib/competencia'
import { formatCurrency } from '@/lib/money'
import type { RespostaProjecao } from '@/features/fluxo-caixa/api'

/**
 * Gráfico da projeção (`docs/08-frontend.md` §7).
 *
 * O backend entrega a série pronta; aqui só há conversão para número para os
 * props do gráfico e do `MoneyText`. Nada é somado, reduzido ou recalculado
 * (§9, regra 2).
 *
 * O gráfico tem largura fixa e fica dentro de um contêiner com rolagem porque
 * o jsdom dos testes não implementa `ResizeObserver` — `ResponsiveContainer`
 * quebraria a suíte sem acrescentar nada. A tabela é o equivalente textual e
 * acessível dos mesmos números (§9, regra 6).
 */

const LARGURA = 760
const ALTURA = 300

const CORES = {
  receitas: 'var(--chart-2)',
  fixas: 'var(--chart-3)',
  parcelas: 'var(--chart-4)',
  meta: 'var(--chart-5)',
  reserva: 'var(--chart-1)',
  saldo: 'var(--primary)',
} as const

interface PontoProjecao {
  readonly rotulo: string
  readonly receitas: number
  readonly fixas: number
  readonly parcelas: number
  readonly meta: number
  readonly reserva: number
  readonly saldoAcumulado: number
}

function Sinal({ texto }: { readonly texto: string }) {
  return (
    <span className="mr-1 inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
      {texto}
    </span>
  )
}

interface ProjecaoChartProps {
  readonly projecao: RespostaProjecao
}

export function ProjecaoChart({ projecao }: ProjecaoChartProps) {
  if (projecao.competencias.length === 0) {
    return (
      <EmptyState
        titulo="Sem competências para projetar"
        descricao="A API não devolveu nenhuma competência para este horizonte."
      />
    )
  }

  const dados: PontoProjecao[] = projecao.competencias.map((competencia) => ({
    rotulo: formatCompetencia(competencia.competencia),
    receitas: Number(competencia.receitas),
    fixas: Number(competencia.fixas),
    parcelas: Number(competencia.parcelas),
    meta: Number(competencia.meta),
    reserva: Number(competencia.reserva),
    saldoAcumulado: Number(competencia.saldoAcumulado),
  }))

  return (
    <figure className="space-y-3">
      <figcaption className="space-y-1">
        <span className="text-sm font-medium">Projeção do saldo por competência</span>
        <span className="block text-xs text-muted-foreground">
          Valores calculados pelo backend. A tabela abaixo descreve os mesmos números do gráfico.
        </span>
      </figcaption>

      <div className="overflow-x-auto" aria-hidden="true">
        <ComposedChart width={LARGURA} height={ALTURA} data={dados}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
          <XAxis dataKey="rotulo" fontSize={12} />
          <YAxis fontSize={12} width={80} />
          <Tooltip formatter={(valor) => formatCurrency(Number(valor))} />
          <Legend />
          <Bar dataKey="receitas" name="Receitas" fill={CORES.receitas} radius={[4, 4, 0, 0]} />
          <Bar dataKey="fixas" name="Fixas" stackId="saidas" fill={CORES.fixas} />
          <Bar dataKey="parcelas" name="Parcelas" stackId="saidas" fill={CORES.parcelas} />
          <Bar dataKey="meta" name="Meta" stackId="saidas" fill={CORES.meta} />
          <Bar dataKey="reserva" name="Reserva" stackId="saidas" fill={CORES.reserva} />
          <Line
            type="monotone"
            dataKey="saldoAcumulado"
            name="Saldo acumulado"
            stroke={CORES.saldo}
            strokeWidth={2}
            dot={false}
          />
        </ComposedChart>
      </div>

      <Table>
        <TableCaption className="sr-only">
          Projeção de fluxo de caixa por competência, com saldo do mês e saldo acumulado.
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Competência</TableHead>
            <TableHead className="text-right">Receitas</TableHead>
            <TableHead className="text-right">Fixas</TableHead>
            <TableHead className="text-right">Parcelas</TableHead>
            <TableHead className="text-right">Meta</TableHead>
            <TableHead className="text-right">Reserva</TableHead>
            <TableHead className="text-right">Saldo do mês</TableHead>
            <TableHead className="text-right">Saldo acumulado</TableHead>
            <TableHead>Sinal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projecao.competencias.map((competencia) => (
            <TableRow key={competencia.competencia}>
              <TableCell className="font-medium">
                {formatCompetencia(competencia.competencia)}
              </TableCell>
              <TableCell className="text-right">
                <MoneyText value={Number(competencia.receitas)} />
              </TableCell>
              <TableCell className="text-right">
                <MoneyText value={Number(competencia.fixas)} />
              </TableCell>
              <TableCell className="text-right">
                <MoneyText value={Number(competencia.parcelas)} />
              </TableCell>
              <TableCell className="text-right">
                <MoneyText value={Number(competencia.meta)} />
              </TableCell>
              <TableCell className="text-right">
                <MoneyText value={Number(competencia.reserva)} />
              </TableCell>
              <TableCell className="text-right">
                <MoneyText
                  value={Number(competencia.saldoProjetado)}
                  tone={Number(competencia.saldoProjetado) < 0 ? 'negative' : 'neutral'}
                />
              </TableCell>
              <TableCell className="text-right">
                <MoneyText
                  value={Number(competencia.saldoAcumulado)}
                  tone={Number(competencia.saldoAcumulado) < 0 ? 'negative' : 'neutral'}
                />
              </TableCell>
              <TableCell>
                {competencia.mesCritico ? <Sinal texto="Mês crítico" /> : null}
                {competencia.baseParcial ? <Sinal texto="Base parcial" /> : null}
                {!competencia.mesCritico && !competencia.baseParcial ? (
                  <span className="text-xs text-muted-foreground">—</span>
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </figure>
  )
}
