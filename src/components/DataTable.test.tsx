import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'

interface ItemExemplo {
  readonly id: string
  readonly nome: string
  readonly valor: number | null
  readonly data: string
}

const ITENS: readonly ItemExemplo[] = [
  { id: '1', nome: 'Mercado Beta', valor: -120.5, data: '2026-09-15' },
  { id: '2', nome: 'Água', valor: 50, data: '2026-09-02' },
  { id: '3', nome: 'Padaria Alfa', valor: null, data: '2026-09-20' },
  { id: '4', nome: 'Academia', valor: -300, data: '2026-09-10' },
]

const COLUNAS: readonly ColunaDataTable<ItemExemplo>[] = [
  {
    id: 'nome',
    cabecalho: 'Nome',
    ordenarPor: (item) => item.nome,
    celula: (item) => item.nome,
  },
  {
    id: 'valor',
    cabecalho: 'Valor',
    alinhamento: 'right',
    ordenarPor: (item) => item.valor,
    celula: (item) => (item.valor === null ? '—' : String(item.valor)),
  },
  {
    id: 'data',
    cabecalho: 'Data',
    ordenarPor: (item) => item.data,
    celula: (item) => item.data,
  },
  {
    id: 'acoes',
    cabecalho: 'Ações',
    alinhamento: 'right',
    celula: () => 'ok',
  },
]

function textosPrimeiraColuna(): string[] {
  const linhas = screen.getAllByRole('row').slice(1)
  return linhas.map((linha) => within(linha).getAllByRole('cell')[0].textContent ?? '')
}

describe('DataTable', () => {
  it('ordena valores numéricos em 3 estados (menor->maior, maior->menor, original) mantendo nulos no final', async () => {
    const usuario = userEvent.setup()
    render(<DataTable dados={ITENS} colunas={COLUNAS} chaveLinha={(item) => item.id} />)

    expect(textosPrimeiraColuna()).toEqual(['Mercado Beta', 'Água', 'Padaria Alfa', 'Academia'])

    const cabecalhoValor = screen.getByRole('columnheader', { name: 'Valor' })
    expect(cabecalhoValor).toHaveAttribute('aria-sort', 'none')

    // 1º clique: menor -> maior (-300, -120.5, 50, null)
    await usuario.click(screen.getByRole('button', { name: 'Valor' }))
    expect(cabecalhoValor).toHaveAttribute('aria-sort', 'ascending')
    expect(textosPrimeiraColuna()).toEqual(['Academia', 'Mercado Beta', 'Água', 'Padaria Alfa'])

    // 2º clique: maior -> menor (50, -120.5, -300, null)
    await usuario.click(screen.getByRole('button', { name: 'Valor' }))
    expect(cabecalhoValor).toHaveAttribute('aria-sort', 'descending')
    expect(textosPrimeiraColuna()).toEqual(['Água', 'Mercado Beta', 'Academia', 'Padaria Alfa'])

    // 3º clique: volta à ordem original
    await usuario.click(screen.getByRole('button', { name: 'Valor' }))
    expect(cabecalhoValor).toHaveAttribute('aria-sort', 'none')
    expect(textosPrimeiraColuna()).toEqual(['Mercado Beta', 'Água', 'Padaria Alfa', 'Academia'])
  })

  it('ordena textos em pt-BR ignorando acentos e troca a coluna ativa corretamente', async () => {
    const usuario = userEvent.setup()
    render(<DataTable dados={ITENS} colunas={COLUNAS} chaveLinha={(item) => item.id} />)

    await usuario.click(screen.getByRole('button', { name: 'Nome' }))
    expect(textosPrimeiraColuna()).toEqual(['Academia', 'Água', 'Mercado Beta', 'Padaria Alfa'])

    await usuario.click(screen.getByRole('button', { name: 'Data' }))
    expect(screen.getByRole('columnheader', { name: 'Nome' })).toHaveAttribute('aria-sort', 'none')
    expect(screen.getByRole('columnheader', { name: 'Data' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    expect(textosPrimeiraColuna()).toEqual(['Água', 'Academia', 'Mercado Beta', 'Padaria Alfa'])

    // Coluna sem ordenarPor não renderiza botão nem aria-sort
    expect(screen.queryByRole('button', { name: 'Ações' })).not.toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Ações' })).not.toHaveAttribute('aria-sort')
  })
})
