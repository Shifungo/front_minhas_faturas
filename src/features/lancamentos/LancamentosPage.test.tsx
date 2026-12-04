import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CategoriaCatalogo, ContaCatalogo } from '@/lib/api/catalogo'
import { toApiError } from '@/lib/problem-details'
import type { LancamentoTemporarioResposta } from '@/features/lancamentos/api'
import { LancamentosPage } from '@/features/lancamentos/LancamentosPage'

/**
 * A tela fala com a API por `@/features/lancamentos/api` e lê o catálogo de
 * `@/lib/api/catalogo`; esses dois módulos cobrem toda a rede.
 */
const apiMock = vi.hoisted(() => ({
  listarLancamentos: vi.fn(),
  criarLancamento: vi.fn(),
  editarLancamento: vi.fn(),
  descartarLancamento: vi.fn(),
}))

vi.mock('@/features/lancamentos/api', () => apiMock)

const catalogoMock = vi.hoisted(() => ({ obterCatalogo: vi.fn() }))

vi.mock('@/lib/api/catalogo', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/catalogo')>()
  return {
    ...original,
    obterCatalogo: catalogoMock.obterCatalogo,
  }
})

const CONTA: ContaCatalogo = {
  id: 'conta-1',
  nome: 'Conta Corrente',
  tipo: 'ContaCorrente',
  cor: '#0ea5e9',
  geraFaturaMensal: false,
  titularId: 'titular-1',
}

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
]

function montarLancamento(
  sobrescrever: Partial<LancamentoTemporarioResposta> = {},
): LancamentoTemporarioResposta {
  return {
    id: 'lancamento-1',
    contaId: 'conta-1',
    categoriaId: 'categoria-mercado',
    data: '2026-03-05',
    competencia: '2026-03',
    valor: 45.9,
    estabelecimento: 'Mercado',
    formaPagamento: 'Pix',
    observacao: null,
    status: 'Pendente',
    transacaoId: null,
    documentoId: null,
    score: null,
    componentes: null,
    conciliadoEm: null,
    criadoEm: '2026-03-05T12:00:00Z',
    atualizadoEm: '2026-03-05T12:00:00Z',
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
      <LancamentosPage competencia={competencia} />
    </QueryClientProvider>,
  )
}

describe('LancamentosPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.listarLancamentos.mockResolvedValue({
      itens: [
        montarLancamento(),
        montarLancamento({
          id: 'lancamento-2',
          estabelecimento: 'Farmácia',
          valor: 30,
          status: 'Sugerido',
        }),
      ],
      total: 2,
    })
    apiMock.criarLancamento.mockResolvedValue(
      montarLancamento({ id: 'lancamento-3', status: 'Sugerido' }),
    )
    apiMock.editarLancamento.mockResolvedValue(montarLancamento())
    apiMock.descartarLancamento.mockResolvedValue(undefined)
    catalogoMock.obterCatalogo.mockResolvedValue({ contas: [CONTA], categorias: CATEGORIAS })
  })

  it('lista os lançamentos da competência com o total devolvido pela API', async () => {
    renderizar('2026-03')

    expect(await screen.findByText('Farmácia')).toBeInTheDocument()
    expect(screen.getByTestId('lancamentos-total')).toHaveTextContent('2 lançamentos')
    expect(apiMock.listarLancamentos).toHaveBeenCalledWith({ competencia: '2026-03' })
  })

  it('registra um lançamento com valor em reais e confirma o status devolvido pela API', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await screen.findByText('Farmácia')
    await usuario.type(screen.getByLabelText('Valor'), '45,90')
    await usuario.type(screen.getByLabelText('Estabelecimento'), 'Padaria')
    await usuario.selectOptions(screen.getByLabelText('Categoria'), 'categoria-mercado')
    await usuario.click(screen.getByRole('button', { name: /registrar lançamento/i }))

    await waitFor(() => expect(apiMock.criarLancamento).toHaveBeenCalledTimes(1))
    expect(apiMock.criarLancamento).toHaveBeenCalledWith(
      expect.objectContaining({
        contaId: 'conta-1',
        categoriaId: 'categoria-mercado',
        valor: 45.9,
        estabelecimento: 'Padaria',
        formaPagamento: null,
        observacao: null,
      }),
    )
    expect(
      await screen.findByText(/sugestão de conciliação aguardando confirmação/i),
    ).toBeInTheDocument()
  })

  it('mostra o erro do campo valor sem chamar a API', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await screen.findByText('Farmácia')
    await usuario.click(screen.getByRole('button', { name: /registrar lançamento/i }))

    expect(await screen.findByText('Informe o valor.')).toBeInTheDocument()
    expect(apiMock.criarLancamento).not.toHaveBeenCalled()
  })

  it('refaz a consulta com o status selecionado no filtro', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await screen.findByText('Farmácia')
    await usuario.selectOptions(screen.getByLabelText('Filtrar por status'), 'Pendente')

    await waitFor(() =>
      expect(apiMock.listarLancamentos).toHaveBeenCalledWith({
        competencia: '2026-03',
        status: 'Pendente',
      }),
    )
  })

  it('descarta o lançamento somente depois da confirmação no diálogo', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await usuario.click(await screen.findByRole('button', { name: 'Descartar Mercado' }))
    const dialogo = await screen.findByRole('dialog')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Descartar' }))

    await waitFor(() => expect(apiMock.descartarLancamento).toHaveBeenCalledWith('lancamento-1'))
    expect(await screen.findByText(/lançamento descartado/i)).toBeInTheDocument()
  })

  it('exibe o detail do ProblemDetails quando a criação falha', async () => {
    apiMock.criarLancamento.mockRejectedValue(
      toApiError(409, {
        title: 'Conflict',
        detail: 'Já existe um lançamento com os mesmos dados.',
      }),
    )

    const usuario = userEvent.setup()
    renderizar('2026-03')

    await screen.findByText('Farmácia')
    await usuario.type(screen.getByLabelText('Valor'), '10,00')
    await usuario.click(screen.getByRole('button', { name: /registrar lançamento/i }))

    expect(
      await screen.findByText('Já existe um lançamento com os mesmos dados.'),
    ).toBeInTheDocument()
  })

  it('degrada para EmptyState quando a competência não tem lançamentos', async () => {
    apiMock.listarLancamentos.mockResolvedValue({ itens: [], total: 0 })

    renderizar('2026-03')

    expect(await screen.findByTestId('empty-state')).toBeInTheDocument()
    expect(screen.getByTestId('lancamentos-total')).toHaveTextContent('0 lançamentos')
  })
})
