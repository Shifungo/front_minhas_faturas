import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  ConfiguracaoFinanceiraResposta,
  TitularResposta,
} from '@/features/configuracoes/api'
import { ConfiguracaoFinanceiraTab } from '@/features/configuracoes/ConfiguracaoFinanceiraTab'
import { TitularesTab } from '@/features/configuracoes/TitularesTab'

const apiMock = vi.hoisted(() => ({
  listarTitulares: vi.fn(),
  criarTitular: vi.fn(),
  editarTitular: vi.fn(),
  obterConfiguracaoFinanceira: vi.fn(),
  salvarConfiguracaoFinanceira: vi.fn(),
  removerOverrideConfiguracaoFinanceira: vi.fn(),
}))

vi.mock('@/features/configuracoes/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/configuracoes/api')>()
  return { ...original, ...apiMock }
})

const TITULAR_PROPRIO: TitularResposta = {
  id: 'tit-proprio',
  nome: 'Titular Principal',
  ehProprio: true,
  ativo: true,
  observacao: null,
  criadoEm: '2026-01-01T00:00:00Z',
  atualizadoEm: '2026-01-01T00:00:00Z',
}

const TITULAR_FAMILIAR: TitularResposta = {
  id: 'tit-familiar',
  nome: 'Maria Silva',
  ehProprio: false,
  ativo: true,
  observacao: 'Cônjuge',
  criadoEm: '2026-01-02T00:00:00Z',
  atualizadoEm: '2026-01-02T00:00:00Z',
}

function montarConfiguracao(
  sobrescrever: Partial<ConfiguracaoFinanceiraResposta> = {},
): ConfiguracaoFinanceiraResposta {
  return {
    id: 'cfg-1',
    titularId: null,
    titularNome: null,
    origem: 'Global',
    possuiOverride: false,
    reservaMinima: 1000,
    percentualPoupanca: 0.1,
    horizonteProjecaoMeses: 12,
    confiancaMinima: 0.8,
    limiteRevisaoValor: 500,
    toleranciaConciliacaoValor: 0.05,
    toleranciaDivergenciaFatura: 0.01,
    criadoEm: '2026-01-01T00:00:00Z',
    atualizadoEm: '2026-01-01T00:00:00Z',
    ...sobrescrever,
  }
}

function renderComQuery(elemento: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })
  return render(<QueryClientProvider client={queryClient}>{elemento}</QueryClientProvider>)
}

describe('Fase 9 — TitularesTab e ConfiguracaoFinanceiraTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.listarTitulares.mockResolvedValue([TITULAR_PROPRIO, TITULAR_FAMILIAR])
    apiMock.criarTitular.mockResolvedValue(TITULAR_FAMILIAR)
    apiMock.editarTitular.mockResolvedValue({ ...TITULAR_FAMILIAR, ativo: false })
    apiMock.obterConfiguracaoFinanceira.mockResolvedValue(montarConfiguracao())
    apiMock.salvarConfiguracaoFinanceira.mockResolvedValue(montarConfiguracao({ reservaMinima: 2500 }))
    apiMock.removerOverrideConfiguracaoFinanceira.mockResolvedValue(undefined)
  })

  it('lista titulares exibindo Principal imutável e permite criar novo titular', async () => {
    const usuario = userEvent.setup()
    renderComQuery(<TitularesTab />)

    expect(await screen.findByText('Principal (Proprietário)')).toBeInTheDocument()
    // Apenas o familiar tem botão Desativar (o proprietário não pode ser desativado).
    expect(screen.getAllByRole('button', { name: 'Desativar' })).toHaveLength(1)

    await usuario.type(screen.getByLabelText('Nome'), 'João Filho')
    await usuario.type(screen.getByLabelText('Observação (opcional)'), 'Cartão adicional')
    await usuario.click(screen.getByRole('button', { name: 'Adicionar titular' }))

    await waitFor(() =>
      expect(apiMock.criarTitular).toHaveBeenCalledWith({
        nome: 'João Filho',
        observacao: 'Cartão adicional',
      }),
    )
  })

  it('permite salvar override por titular e remover override voltando ao global', async () => {
    const usuario = userEvent.setup()
    apiMock.obterConfiguracaoFinanceira.mockImplementation((titularId: string | null) =>
      Promise.resolve(
        titularId === 'tit-familiar'
          ? montarConfiguracao({
              id: 'cfg-2',
              titularId: 'tit-familiar',
              titularNome: 'Maria Silva',
              origem: 'Titular',
              possuiOverride: true,
              reservaMinima: 2500,
            })
          : montarConfiguracao(),
      ),
    )

    renderComQuery(<ConfiguracaoFinanceiraTab />)

    expect(await screen.findByText('Origem: Global')).toBeInTheDocument()

    await usuario.selectOptions(screen.getByLabelText('Escopo da configuração'), 'tit-familiar')

    expect(await screen.findByText('Override próprio do titular')).toBeInTheDocument()
    await usuario.click(
      screen.getByRole('button', { name: 'Remover override (voltar ao global)' }),
    )

    await waitFor(() =>
      expect(apiMock.removerOverrideConfiguracaoFinanceira).toHaveBeenCalledWith('tit-familiar'),
    )
  })
})
