import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

export type DirecaoOrdenacao = 'asc' | 'desc'

export interface EstadoOrdenacao {
  readonly colunaId: string
  readonly direcao: DirecaoOrdenacao
}

export type ValorOrdenavel = string | number | boolean | null | undefined

export interface ColunaDataTable<T> {
  readonly id: string
  readonly cabecalho: string
  readonly alinhamento?: 'left' | 'right'
  /**
   * Extrator do valor usado na ordenação. Quando definido, o cabeçalho vira um
   * botão interativo com ciclo de 3 estados (`asc` → `desc` → ordem original).
   */
  readonly ordenarPor?: (item: T) => ValorOrdenavel
  readonly classeCabecalho?: string
  readonly classeCelula?: string | ((item: T) => string | undefined)
  /** Renderizador da célula. Obrigatório quando `renderLinha` não é fornecido. */
  readonly celula?: (item: T) => ReactNode
}

export interface DataTableProps<T> {
  readonly dados: readonly T[]
  readonly colunas: readonly ColunaDataTable<T>[]
  readonly chaveLinha: (item: T) => string
  readonly legenda?: string
  readonly classeLinha?: (item: T) => string | undefined
  readonly testIdLinha?: string | ((item: T) => string | undefined)
  /**
   * Renderizador completo de `<TableRow>` para tabelas cujas linhas mantêm
   * estado local ou diálogos próprios (ex.: `TransacoesTable`, `LancamentosTable`).
   */
  readonly renderLinha?: (item: T) => ReactNode
  /** Ordenação controlada opcional (preparada para ordenação server-side futura). */
  readonly ordenacao?: EstadoOrdenacao | null
  readonly aoAlterarOrdenacao?: (proxima: EstadoOrdenacao | null) => void
  readonly ordenacaoInicial?: EstadoOrdenacao | null
  readonly className?: string
  readonly testId?: string
}

const COMPARADOR_TEXTO = new Intl.Collator('pt-BR', {
  sensitivity: 'base',
  numeric: true,
})

function ehVazio(valor: ValorOrdenavel): boolean {
  return valor === null || valor === undefined || (typeof valor === 'number' && Number.isNaN(valor))
}

function compararValores(a: ValorOrdenavel, b: ValorOrdenavel, direcao: DirecaoOrdenacao): number {
  const aVazio = ehVazio(a)
  const bVazio = ehVazio(b)

  // Nulos/indefinidos sempre vão para o final, independente da direção.
  if (aVazio && bVazio) return 0
  if (aVazio) return 1
  if (bVazio) return -1

  let resultado: number
  if (typeof a === 'number' && typeof b === 'number') {
    resultado = a - b
  } else if (typeof a === 'boolean' && typeof b === 'boolean') {
    resultado = Number(a) - Number(b)
  } else {
    resultado = COMPARADOR_TEXTO.compare(String(a), String(b))
  }

  return direcao === 'asc' ? resultado : -resultado
}

/**
 * Tabela reutilizável com ordenação de 3 estados por coluna (`asc` → `desc` → original).
 *
 * Construída sobre os primitivos de `@/components/ui/table`, suporta tanto
 * colunas declarativas (`celula`) quanto linhas customizadas (`renderLinha`),
 * mantendo `aria-sort` e acessibilidade por teclado em todas as telas.
 */
export function DataTable<T>({
  dados,
  colunas,
  chaveLinha,
  legenda,
  classeLinha,
  testIdLinha,
  renderLinha,
  ordenacao,
  aoAlterarOrdenacao,
  ordenacaoInicial = null,
  className,
  testId,
}: DataTableProps<T>) {
  const [ordenacaoInterna, setOrdenacaoInterna] = useState<EstadoOrdenacao | null>(ordenacaoInicial)

  const controlada = ordenacao !== undefined
  const ordenacaoAtiva = controlada ? ordenacao : ordenacaoInterna

  function alternarOrdenacao(colunaId: string) {
    let proxima: EstadoOrdenacao | null
    if (ordenacaoAtiva === null || ordenacaoAtiva.colunaId !== colunaId) {
      proxima = { colunaId, direcao: 'asc' }
    } else if (ordenacaoAtiva.direcao === 'asc') {
      proxima = { colunaId, direcao: 'desc' }
    } else {
      proxima = null
    }

    if (!controlada) {
      setOrdenacaoInterna(proxima)
    }
    aoAlterarOrdenacao?.(proxima)
  }

  const dadosOrdenados = useMemo(() => {
    if (ordenacaoAtiva === null) {
      return dados
    }

    const coluna = colunas.find((item) => item.id === ordenacaoAtiva.colunaId)
    if (coluna?.ordenarPor === undefined) {
      return dados
    }

    const extrair = coluna.ordenarPor
    return dados.toSorted((a, b) =>
      compararValores(extrair(a), extrair(b), ordenacaoAtiva.direcao),
    )
  }, [dados, colunas, ordenacaoAtiva])

  return (
    <div className={cn('overflow-x-auto', className)} data-testid={testId}>
      <Table>
        {legenda !== undefined ? <TableCaption className="sr-only">{legenda}</TableCaption> : null}
        <TableHeader>
          <TableRow>
            {colunas.map((coluna) => {
              const ordenavel = coluna.ordenarPor !== undefined
              const ativa = ordenacaoAtiva?.colunaId === coluna.id
              const direcao = ativa ? ordenacaoAtiva.direcao : null
              const alinhadaDireita = coluna.alinhamento === 'right'
              const ariaSort = !ordenavel
                ? undefined
                : direcao === 'asc'
                  ? 'ascending'
                  : direcao === 'desc'
                    ? 'descending'
                    : 'none'

              return (
                <TableHead
                  key={coluna.id}
                  scope="col"
                  aria-sort={ariaSort}
                  className={cn(alinhadaDireita && 'text-right', coluna.classeCabecalho)}
                >
                  {ordenavel ? (
                    <button
                      type="button"
                      onClick={() => alternarOrdenacao(coluna.id)}
                      className={cn(
                        'inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-sm',
                        alinhadaDireita && 'ml-auto flex-row-reverse',
                      )}
                    >
                      <span>{coluna.cabecalho}</span>
                      {direcao === 'asc' ? (
                        <ArrowUpIcon className="size-3.5 shrink-0" aria-hidden="true" />
                      ) : direcao === 'desc' ? (
                        <ArrowDownIcon className="size-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <ArrowUpDownIcon
                          className="size-3.5 shrink-0 opacity-45"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  ) : (
                    coluna.cabecalho
                  )}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {dadosOrdenados.map((item) => {
            if (renderLinha !== undefined) {
              return renderLinha(item)
            }

            const rowTestId =
              typeof testIdLinha === 'function' ? testIdLinha(item) : testIdLinha

            return (
              <TableRow
                key={chaveLinha(item)}
                className={classeLinha?.(item)}
                data-testid={rowTestId}
              >
                {colunas.map((coluna) => {
                  const classeExtra =
                    typeof coluna.classeCelula === 'function'
                      ? coluna.classeCelula(item)
                      : coluna.classeCelula

                  return (
                    <TableCell
                      key={coluna.id}
                      className={cn(coluna.alinhamento === 'right' && 'text-right', classeExtra)}
                    >
                      {coluna.celula?.(item)}
                    </TableCell>
                  )
                })}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
