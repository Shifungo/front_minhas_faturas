import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CategoriaCatalogo } from '@/lib/api/catalogo'
import type {
  RespostaFilaRevisao,
  RespostaRevisao,
  TransacaoEmRevisao,
} from '@/features/revisao/api'
import { RevisaoPage } from '@/features/revisao/RevisaoPage'

/**
 * A feature conversa com a API por `@/features/revisao/api` e lê o catálogo de
 * `@/lib/api/catalogo`, então esses dois módulos cobrem toda a rede da tela.
 */
const apiMock = vi.hoisted(() => ({
  listarRevisao: vi.fn(),
  aprovarRevisao: vi.fn(),
  corrigirRevisao: vi.fn(),
  aplicarRetroativo: vi.fn(),
}))

vi.mock('@/features/revisao/api', () => apiMock)

const catalogoMock = vi.hoisted(() => ({ obterCatalogo: vi.fn() }))

vi.mock('@/lib/api/catalogo', () => catalogoMock)

const CATEGORIAS: CategoriaCatalogo[] = [
  {
    id: 'categoria-mercado',
    nome: 'Mercado',
    tipo: 'Despesa',
    categoriaPaiId: null,
    essencial: true,
    sistema: false,
    cor: '#22c55e',
  },
  {
    id: 'categoria-transporte',
    nome: 'Transporte',
    tipo: 'Despesa',
    categoriaPaiId: null,
    essencial: false,
    sistema: false,
    cor: '#0ea5e9',
  },
]

function montarItem(sobrescrever: Partial<TransacaoEmRevisao> = {}): TransacaoEmRevisao {
  return {
    id: 'transacao-1',
    documentoId: 'documento-1',
    contaId: 'conta-1',
    competencia: '2026-03',
    dataCompra: '2026-03-05',
    estabelecimento: 'Mercado',
    valor: 123.45,
    categoriaId: 'categoria-mercado',
    nomeCategoria: 'Mercado',
    confianca: 0.42,
    motivo: 'ConfiancaAbaixoDoMinimo, PossivelDuplicata',
    motivos: ['ConfiancaAbaixoDoMinimo', 'PossivelDuplicata'],
    parcelaAtual: null,
    criadoEm: '2026-03-06T10:00:00Z',
    ...sobrescrever,
  }
}

function montarFila(sobrescrever: Partial<RespostaFilaRevisao> = {}): RespostaFilaRevisao {
  return {
    competencia: '2026-03',
    total: 2,
    itens: [
      montarItem(),
      montarItem({
        id: 'transacao-2',
        estabelecimento: 'Padaria Pão Quente',
        valor: 18.5,
        categoriaId: 'categoria-mercado',
        nomeCategoria: null,
        confianca: null,
        motivo: 'CategoriaIndefinida',
        motivos: ['CategoriaIndefinida'],
      }),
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
      <RevisaoPage competencia={competencia} />
    </QueryClientProvider>,
  )
}

describe('RevisaoPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.listarRevisao.mockResolvedValue(montarFila())
    catalogoMock.obterCatalogo.mockResolvedValue({ contas: [], categorias: CATEGORIAS })
  })

  it('lista a fila com os motivos traduzidos e o total devolvido pela API', async () => {
    renderizar('2026-03')

    expect(await screen.findByText('Padaria Pão Quente')).toBeInTheDocument()
    expect(screen.getAllByText('Mercado').length).toBeGreaterThan(0)
    expect(screen.getByText('Confiança abaixo do mínimo')).toBeInTheDocument()
    expect(screen.getByText('Possível duplicata')).toBeInTheDocument()
    expect(screen.getByText('Categoria indefinida')).toBeInTheDocument()
    expect(screen.getByTestId('revisao-total')).toHaveTextContent('2 lançamentos pendentes')
    expect(apiMock.listarRevisao).toHaveBeenCalledWith('2026-03')
  })

  it('aprova o item e confirma com a categoria devolvida pela API', async () => {
    apiMock.aprovarRevisao.mockResolvedValue({
      transacaoId: 'transacao-1',
      status: 'Aprovado',
      categoriaId: 'categoria-mercado',
      nomeCategoria: 'Mercado',
      regraId: null,
      regraCriada: false,
      transacoesAtualizadas: 0,
    } satisfies RespostaRevisao)

    const usuario = userEvent.setup()
    renderizar('2026-03')

    await usuario.click((await screen.findAllByRole('button', { name: 'Aprovar' }))[0])

    await waitFor(() => {
      expect(apiMock.aprovarRevisao).toHaveBeenCalledWith('transacao-1')
    })
    expect(await screen.findByText('Transação aprovada em Mercado.')).toBeInTheDocument()
  })

  it('corrige a categoria e reaplica a regra retroativamente', async () => {
    apiMock.corrigirRevisao.mockResolvedValue({
      transacaoId: 'transacao-1',
      status: 'Corrigido',
      categoriaId: 'categoria-transporte',
      nomeCategoria: 'Transporte',
      regraId: 'regra-1',
      regraCriada: true,
      nomeExibicao: 'Padaria Pão Quente',
      transacoesAtualizadas: 0,
    } satisfies RespostaRevisao)
    apiMock.aplicarRetroativo.mockResolvedValue({
      termoBusca: 'mercado',
      competenciaInicial: '2026-01',
      categoriaId: 'categoria-transporte',
      transacoesReclassificadas: 3,
    })

    const usuario = userEvent.setup()
    renderizar('2026-03')

    await usuario.click((await screen.findAllByRole('button', { name: 'Corrigir' }))[0])
    await usuario.selectOptions(await screen.findByLabelText('Categoria'), 'categoria-transporte')

    const campoEstabelecimento = screen.getByLabelText('Nome de exibição')
    await usuario.clear(campoEstabelecimento)
    await usuario.type(campoEstabelecimento, 'Padaria Pão Quente')
    await usuario.click(screen.getByRole('button', { name: 'Confirmar correção' }))

    await waitFor(() => {
      expect(apiMock.corrigirRevisao).toHaveBeenCalledWith('transacao-1', {
        categoriaId: 'categoria-transporte',
        estabelecimento: 'Padaria Pão Quente',
        nomeExibicao: 'Padaria Pão Quente',
        aplicarFuturas: true,
        escopoGlobal: false,
        aplicarAnteriores: false,
      })
    })

    expect(await screen.findByText('Transação corrigida para Transporte.')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Aplicar retroativamente' }))
    expect(await screen.findByLabelText('Competência inicial (opcional)')).toHaveValue('2026-03')
    await usuario.click(screen.getByRole('button', { name: 'Aplicar' }))

    await waitFor(() => {
      expect(apiMock.aplicarRetroativo).toHaveBeenCalledWith('transacao-1', {
        competenciaInicial: '2026-03',
      })
    })
    expect(await screen.findByText('3 transações reclassificadas.')).toBeInTheDocument()
  })

  it('mostra o estado vazio quando não há lançamentos pendentes', async () => {
    apiMock.listarRevisao.mockResolvedValue({ competencia: '2026-03', total: 0, itens: [] })

    renderizar(null)

    expect(await screen.findByTestId('empty-state')).toHaveTextContent('Fila de revisão vazia')
    expect(apiMock.listarRevisao).toHaveBeenCalledWith(null)
  })
})
