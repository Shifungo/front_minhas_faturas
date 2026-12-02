import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CategoriaResposta, ContaResposta } from '@/features/configuracoes/api'
import { ConfiguracoesPage } from '@/features/configuracoes/ConfiguracoesPage'
import { toApiError } from '@/lib/problem-details'

const apiMock = vi.hoisted(() => ({
  listarBancos: vi.fn(),
  listarTitulares: vi.fn(),
  listarContas: vi.fn(),
  criarConta: vi.fn(),
  editarConta: vi.fn(),
  removerConta: vi.fn(),
  listarCategorias: vi.fn(),
  criarCategoria: vi.fn(),
  removerCategoria: vi.fn(),
  listarRegras: vi.fn(),
  criarRegra: vi.fn(),
  removerRegra: vi.fn(),
  listarDespesasRecorrentes: vi.fn(),
  listarReceitasRecorrentes: vi.fn(),
  listarPrevistos: vi.fn(),
  listarOrcamentos: vi.fn(),
  listarMetas: vi.fn(),
}))

vi.mock('@/features/configuracoes/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/configuracoes/api')>()
  return {
    ...original,
    listarBancos: apiMock.listarBancos,
    listarTitulares: apiMock.listarTitulares,
    listarContas: apiMock.listarContas,
    criarConta: apiMock.criarConta,
    editarConta: apiMock.editarConta,
    removerConta: apiMock.removerConta,
    listarCategorias: apiMock.listarCategorias,
    criarCategoria: apiMock.criarCategoria,
    removerCategoria: apiMock.removerCategoria,
    listarRegras: apiMock.listarRegras,
    criarRegra: apiMock.criarRegra,
    removerRegra: apiMock.removerRegra,
    listarDespesasRecorrentes: apiMock.listarDespesasRecorrentes,
    listarReceitasRecorrentes: apiMock.listarReceitasRecorrentes,
    listarPrevistos: apiMock.listarPrevistos,
    listarOrcamentos: apiMock.listarOrcamentos,
    listarMetas: apiMock.listarMetas,
  }
})

function montarConta(sobrescrever: Partial<ContaResposta> = {}): ContaResposta {
  return {
    id: 'conta-1',
    bancoId: 341,
    bancoNome: 'Itaú Unibanco',
    titularId: 'titular-1',
    titularNome: 'Titular Principal',
    nome: 'Conta Corrente',
    tipo: 'ContaCorrente',
    diaFechamento: null,
    diaVencimento: null,
    geraFaturaMensal: false,
    limiteCredito: 0,
    cor: '#2563eb',
    ativa: true,
    vigenciaInicio: '2026-01-01',
    vigenciaFim: null,
    criadoEm: '2026-01-01T00:00:00Z',
    atualizadoEm: '2026-01-01T00:00:00Z',
    ...sobrescrever,
  }
}

function montarCategoria(sobrescrever: Partial<CategoriaResposta> = {}): CategoriaResposta {
  return {
    id: 'cat-1',
    nome: 'Mercado',
    tipo: 'Despesa',
    categoriaPaiId: null,
    essencial: true,
    cor: '#16a34a',
    sistema: false,
    ordem: 10,
    ativa: true,
    criadoEm: '2026-01-01T00:00:00Z',
    atualizadoEm: '2026-01-01T00:00:00Z',
    ...sobrescrever,
  }
}

function renderizar() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <ConfiguracoesPage />
    </QueryClientProvider>,
  )
}

describe('ConfiguracoesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.listarBancos.mockResolvedValue([
      { id: 341, nome: 'Itaú Unibanco', codigo: '341' },
      { id: 260, nome: 'Nubank', codigo: '260' },
    ])
    apiMock.listarTitulares.mockResolvedValue([{ id: 'titular-1', nome: 'Titular Principal' }])
    apiMock.listarContas.mockResolvedValue([
      montarConta(),
      montarConta({
        id: 'conta-2',
        nome: 'Cartão Platinum',
        tipo: 'CartaoCredito',
        geraFaturaMensal: true,
        limiteCredito: 8000,
      }),
    ])
    apiMock.criarConta.mockResolvedValue(
      montarConta({ id: 'conta-3', nome: 'Itaú Black', tipo: 'CartaoCredito', geraFaturaMensal: true }),
    )
    apiMock.editarConta.mockResolvedValue(montarConta({ geraFaturaMensal: true }))
    apiMock.removerConta.mockResolvedValue(undefined)

    apiMock.listarCategorias.mockResolvedValue([
      montarCategoria(),
      montarCategoria({ id: 'cat-sys', nome: 'Pendente', sistema: true, essencial: false }),
    ])
    apiMock.criarCategoria.mockResolvedValue(montarCategoria({ id: 'cat-2', nome: 'Pets' }))
    apiMock.removerCategoria.mockResolvedValue(undefined)
    apiMock.listarRegras.mockResolvedValue([])
    apiMock.listarDespesasRecorrentes.mockResolvedValue([])
    apiMock.listarReceitasRecorrentes.mockResolvedValue([])
    apiMock.listarPrevistos.mockResolvedValue([])
    apiMock.listarOrcamentos.mockResolvedValue([])
    apiMock.listarMetas.mockResolvedValue([])
  })

  it('lista contas ativas e permite criar uma nova conta pela API', async () => {
    const usuario = userEvent.setup()
    renderizar()

    const tabela = await screen.findByTestId('configuracoes-contas')
    expect(within(tabela).getByText('Conta Corrente')).toBeInTheDocument()
    expect(within(tabela).getByText('Cartão Platinum')).toBeInTheDocument()
    expect(screen.queryByTestId('configuracoes-aviso')).not.toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Nome'), 'Itaú Black')
    await usuario.click(screen.getByRole('button', { name: 'Adicionar conta' }))

    await waitFor(() => {
      expect(apiMock.criarConta).toHaveBeenCalledWith(
        expect.objectContaining({
          bancoId: 341,
          nome: 'Itaú Black',
          tipo: 'CartaoCredito',
          geraFaturaMensal: true,
        }),
      )
    })
  })

  it('permite desativar uma conta existente', async () => {
    const usuario = userEvent.setup()
    renderizar()

    const botao = await screen.findByRole('button', { name: 'Desativar Conta Corrente' })
    await usuario.click(botao)

    await waitFor(() => {
      expect(apiMock.removerConta).toHaveBeenCalledWith('conta-1')
    })
  })

  it('permite criar categoria e protege categorias de sistema na aba Categorias', async () => {
    const usuario = userEvent.setup()
    renderizar()

    await usuario.click(screen.getByRole('tab', { name: 'Categorias' }))

    const tabela = await screen.findByTestId('configuracoes-categorias')
    expect(within(tabela).getByText('Mercado')).toBeInTheDocument()
    expect(within(tabela).getByText('Protegida')).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Nome'), 'Pets')
    await usuario.click(screen.getByRole('button', { name: 'Adicionar categoria' }))

    await waitFor(() => {
      expect(apiMock.criarCategoria).toHaveBeenCalledWith(
        expect.objectContaining({
          nome: 'Pets',
          tipo: 'Despesa',
        }),
      )
    })
  })

  it('mostra o ErrorState quando a listagem de contas falha', async () => {
    apiMock.listarContas.mockRejectedValue(
      toApiError(500, { detail: 'Falha ao carregar contas.' }),
    )

    renderizar()

    const erro = await screen.findByTestId('error-state')
    expect(erro).toHaveTextContent('Falha ao carregar contas.')
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument()
  })
})
