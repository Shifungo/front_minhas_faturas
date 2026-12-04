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
          titularId: 'titular-1',
          nome: 'Itaú Black',
          tipo: 'CartaoCredito',
          geraFaturaMensal: true,
        }),
      )
    })
  })

  it('oculta campos de cartão para ContaCorrente e preenche banco/titular ao vincular cartão a uma conta corrente', async () => {
    apiMock.listarTitulares.mockResolvedValue([
      { id: 'titular-1', nome: 'Titular Principal', ehProprio: true, ativo: true },
      { id: 'titular-2', nome: 'Maria', ehProprio: false, ativo: true },
    ])
    apiMock.listarContas.mockResolvedValue([
      montarConta({
        id: 'cc-nubank-maria',
        bancoId: 260,
        bancoNome: 'Nubank',
        titularId: 'titular-2',
        titularNome: 'Maria',
        nome: 'Nubank CC Maria',
        tipo: 'ContaCorrente',
      }),
    ])

    const usuario = userEvent.setup()
    renderizar()

    await screen.findByText('Nubank CC Maria')

    await usuario.selectOptions(screen.getByLabelText('Tipo'), 'ContaCorrente')
    expect(screen.queryByLabelText('Dia fechamento')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Conta corrente vinculada (opcional)')).not.toBeInTheDocument()

    await usuario.selectOptions(screen.getByLabelText('Tipo'), 'CartaoCredito')
    await usuario.selectOptions(
      screen.getByLabelText('Conta corrente vinculada (opcional)'),
      'cc-nubank-maria',
    )
    expect(screen.getByLabelText('Banco')).toHaveValue('260')
    expect(screen.getByLabelText('Titular')).toHaveValue('titular-2')

    await usuario.type(screen.getByLabelText('Nome'), 'Nubank Ultravioleta')
    await usuario.click(screen.getByRole('button', { name: 'Adicionar conta' }))

    await waitFor(() => {
      expect(apiMock.criarConta).toHaveBeenCalledWith(
        expect.objectContaining({
          bancoId: 260,
          titularId: 'titular-2',
          nome: 'Nubank Ultravioleta',
          tipo: 'CartaoCredito',
          contaPaiId: 'cc-nubank-maria',
        }),
      )
    })
  })

  it('permite alterar o titular de uma conta existente para um dependente', async () => {
    apiMock.listarTitulares.mockResolvedValue([
      { id: 'titular-1', nome: 'Titular Principal', ehProprio: true, ativo: true },
      { id: 'titular-2', nome: 'Maria', ehProprio: false, ativo: true },
    ])

    const usuario = userEvent.setup()
    renderizar()

    const seletorTitular = await screen.findByLabelText('Titular de Conta Corrente')
    await usuario.selectOptions(seletorTitular, 'titular-2')

    await waitFor(() => {
      expect(apiMock.editarConta).toHaveBeenCalledWith(
        'conta-1',
        expect.objectContaining({
          titularId: 'titular-2',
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

  it('permite criar regra apenas com termo e Ignorar nos cálculos na aba Regras', async () => {
    const usuario = userEvent.setup()
    apiMock.listarRegras.mockResolvedValue([
      {
        id: 'regra-1',
        termoBuscaOriginal: 'PAGAMENTO ON LINE',
        termoBuscaNormalizado: 'PAGAMENTO ON LINE',
        categoriaId: null,
        categoriaNome: null,
        nomeExibicao: 'Pagamento de fatura anterior',
        contaId: null,
        contaNome: null,
        prioridade: 1000,
        origemRegra: 'Manual',
        acertos: 2,
        ativa: true,
        criadoEm: '2026-12-03T10:00:00Z',
        atualizadoEm: '2026-12-03T10:00:00Z',
        recorrenciaId: null,
        recorrenciaDescricao: null,
        ignorarEmCalculos: true,
      },
    ])
    apiMock.criarRegra.mockResolvedValue({
      id: 'regra-2',
      termoBuscaOriginal: 'PGTO FATURA',
      termoBuscaNormalizado: 'PGTO FATURA',
      categoriaId: null,
      categoriaNome: null,
      nomeExibicao: 'PGTO FATURA',
      contaId: null,
      contaNome: null,
      prioridade: 1000,
      origemRegra: 'Manual',
      acertos: 0,
      ativa: true,
      criadoEm: '2026-12-03T10:00:00Z',
      atualizadoEm: '2026-12-03T10:00:00Z',
      recorrenciaId: null,
      recorrenciaDescricao: null,
      ignorarEmCalculos: true,
    })

    renderizar()
    await usuario.click(screen.getByRole('tab', { name: 'Regras' }))

    const tabela = await screen.findByTestId('configuracoes-regras')
    expect(within(tabela).getByText('PAGAMENTO ON LINE')).toBeInTheDocument()
    expect(within(tabela).getByText('Ignorar')).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Termo na fatura'), 'PGTO FATURA')
    await usuario.click(screen.getByLabelText(/Ignorar nos cálculos/))
    await usuario.click(screen.getByRole('button', { name: 'Adicionar regra' }))

    await waitFor(() => {
      expect(apiMock.criarRegra).toHaveBeenCalledWith({
        termoBuscaOriginal: 'PGTO FATURA',
        categoriaId: null,
        nomeExibicao: null,
        contaId: null,
        ignorarEmCalculos: true,
      })
    })
  })
})
