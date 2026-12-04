import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Catalogo } from '@/lib/api/catalogo'
import { toApiError } from '@/lib/problem-details'
import type { CompraResposta } from '@/features/compras/api'
import { ComprasPage } from '@/features/compras/ComprasPage'

/**
 * A tela fala com a API por `@/features/compras/api` e com o catálogo por
 * `@/lib/api/catalogo`. Os mocks preservam as constantes dos módulos e trocam
 * só as funções de rede.
 */
const apiMock = vi.hoisted(() => ({
  criarCompra: vi.fn(),
  obterCompra: vi.fn(),
  obterCatalogo: vi.fn(),
}))

vi.mock('@/features/compras/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/compras/api')>()
  return { ...original, criarCompra: apiMock.criarCompra, obterCompra: apiMock.obterCompra }
})

vi.mock('@/lib/api/catalogo', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/catalogo')>()
  return { ...original, obterCatalogo: apiMock.obterCatalogo }
})

function montarCatalogo(): Catalogo {
  return {
    contas: [
      {
        id: 'conta-1',
        nome: 'Conta Corrente',
        tipo: 'ContaCorrente',
        cor: '#2563eb',
        geraFaturaMensal: false,
        titularId: 'titular-1',
      },
    ],
    categorias: [
      {
        id: 'categoria-1',
        nome: 'Mercado',
        tipo: 'Despesa',
        categoriaPaiId: null,
        essencial: true,
        sistema: false,
        cor: '#16a34a',
      },
    ],
    titulares: [],
  }
}

function montarCompra(sobrescrever: Partial<CompraResposta> = {}): CompraResposta {
  return {
    id: 'compra-1',
    contaId: 'conta-1',
    categoriaId: 'categoria-1',
    estabelecimento: 'Loja Centro',
    dataCompra: '2026-03-10',
    totalParcelas: 3,
    valorParcela: 800,
    valorTotal: 2400,
    competenciaPrimeiraParcela: '2026-03',
    status: 'Ativa',
    criadoEm: '2026-03-10T12:00:00+00:00',
    parcelas: [
      { id: 'parcela-1', numero: 1, competencia: '2026-03', valorPrevisto: 800, status: 'Prevista' },
      { id: 'parcela-2', numero: 2, competencia: '2026-04', valorPrevisto: 800, status: 'Prevista' },
      { id: 'parcela-3', numero: 3, competencia: '2026-05', valorPrevisto: 800, status: 'Prevista' },
    ],
    ...sobrescrever,
  }
}

function renderizar(competencia: string | null) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <ComprasPage competencia={competencia} />
    </QueryClientProvider>,
  )
}

async function preencherFormulario(usuario: ReturnType<typeof userEvent.setup>) {
  await screen.findByRole('option', { name: 'Conta Corrente' })
  await usuario.selectOptions(screen.getByLabelText('Conta'), 'conta-1')
  await usuario.selectOptions(screen.getByLabelText('Categoria'), 'categoria-1')
  await usuario.type(screen.getByLabelText('Estabelecimento'), 'Loja Centro')
  fireEvent.change(screen.getByLabelText('Data da compra'), { target: { value: '2026-03-10' } })
  await usuario.type(screen.getByLabelText('Valor total'), '2400')
  await usuario.type(screen.getByLabelText('Parcelas'), '3')
}

describe('ComprasPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.obterCatalogo.mockResolvedValue(montarCatalogo())
    apiMock.criarCompra.mockResolvedValue(montarCompra())
    apiMock.obterCompra.mockResolvedValue(montarCompra())
  })

  it('registra a compra com os valores digitados e mostra as parcelas devolvidas pela API', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await preencherFormulario(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Registrar compra' }))

    await waitFor(() => {
      expect(apiMock.criarCompra).toHaveBeenCalledWith({
        contaId: 'conta-1',
        categoriaId: 'categoria-1',
        estabelecimento: 'Loja Centro',
        dataCompra: '2026-03-10',
        totalParcelas: 3,
        valorTotal: 2400,
        competenciaPrimeiraParcela: '2026-03',
      })
    })

    const detalhe = await screen.findByTestId('compra-detalhe')
    expect(within(detalhe).getByText('Loja Centro')).toBeTruthy()
    expect(within(detalhe).getAllByText('03/2026').length).toBeGreaterThan(0)
    expect(within(detalhe).getByText('04/2026')).toBeTruthy()
    expect(within(detalhe).getByText('05/2026')).toBeTruthy()

    const valores = within(detalhe)
      .getAllByTestId('money-text')
      .map((elemento) => elemento.textContent ?? '')
      .join(' ')

    expect(valores).toContain('2.400,00')
    expect(valores).toContain('800,00')
    expect(screen.getByText(/Compra registrada com 3 parcelas/)).toBeTruthy()
  })

  it('bloqueia o envio quando os campos obrigatórios estão vazios', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await screen.findByRole('option', { name: 'Conta Corrente' })
    await usuario.click(screen.getByRole('button', { name: 'Registrar compra' }))

    expect(await screen.findByText('Selecione a conta.')).toBeTruthy()
    expect(screen.getByText('Selecione a categoria.')).toBeTruthy()
    expect(screen.getByText('Informe o estabelecimento.')).toBeTruthy()
    expect(screen.getByText('Informe a data da compra.')).toBeTruthy()
    expect(screen.getByText('Informe o valor total.')).toBeTruthy()
    expect(screen.getByText('Informe o número de parcelas.')).toBeTruthy()
    expect(apiMock.criarCompra).not.toHaveBeenCalled()
  })

  it('mostra o detalhe do problema quando a API recusa a compra duplicada', async () => {
    const usuario = userEvent.setup()
    apiMock.criarCompra.mockRejectedValue(
      toApiError(409, { detail: 'Já existe uma compra com os mesmos dados.' }),
    )
    renderizar('2026-03')

    await preencherFormulario(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Registrar compra' }))

    const erro = await screen.findByTestId('compra-erro')
    expect(within(erro).getByText('Já existe uma compra com os mesmos dados.')).toBeTruthy()
    expect(screen.queryByTestId('compra-detalhe')).toBeNull()
  })

  it('consulta uma compra existente pelo identificador', async () => {
    const usuario = userEvent.setup()
    apiMock.obterCompra.mockResolvedValue(montarCompra({ estabelecimento: 'Mercado Central' }))
    renderizar(null)

    await usuario.type(screen.getByLabelText('Consultar compra pelo identificador'), 'compra-99')
    await usuario.click(screen.getByRole('button', { name: 'Consultar' }))

    const detalhe = await screen.findByTestId('compra-detalhe')
    expect(within(detalhe).getByText('Mercado Central')).toBeTruthy()
    expect(apiMock.obterCompra).toHaveBeenCalledWith('compra-99')
  })
})
