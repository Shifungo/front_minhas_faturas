import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toApiError } from '@/lib/problem-details'
import type {
  RespostaLimites,
  RespostaProjecao,
  RespostaRelatorioCompetencia,
} from '@/features/fluxo-caixa/api'
import { FluxoCaixaPage } from '@/features/fluxo-caixa/FluxoCaixaPage'

/**
 * A tela fala com a API apenas por `@/features/fluxo-caixa/api`. O mock mantém
 * as constantes do módulo (horizontes) e substitui só as três leituras.
 */
const apiMock = vi.hoisted(() => ({
  obterProjecao: vi.fn(),
  obterLimites: vi.fn(),
  obterRelatorioCompetencia: vi.fn(),
}))

vi.mock('@/features/fluxo-caixa/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/fluxo-caixa/api')>()
  return { ...original, ...apiMock }
})

function montarProjecao(sobrescrever: Partial<RespostaProjecao> = {}): RespostaProjecao {
  return {
    horizonteMeses: 12,
    competencias: [
      {
        competencia: '2026-03',
        receitas: 8000,
        fixas: 3000,
        parcelas: 900,
        meta: 500,
        reserva: 300,
        saldoProjetado: 3300,
        saldoAcumulado: 3300,
        mesCritico: false,
        baseParcial: false,
      },
      {
        competencia: '2026-04',
        receitas: 8000,
        fixas: 3000,
        parcelas: 900,
        meta: 500,
        reserva: 300,
        saldoProjetado: 2400,
        saldoAcumulado: 2400,
        mesCritico: true,
        baseParcial: true,
      },
    ],
    saldoMinimoProjetado: 2400,
    competenciaDoMinimo: '2026-04',
    ...sobrescrever,
  }
}

function montarLimites(sobrescrever: Partial<RespostaLimites> = {}): RespostaLimites {
  return {
    competencia: '2026-03',
    budgetVariavel: 2000,
    variavelReal: 1560,
    consumoPercentual: 0.78,
    esperadoPercentual: 0.5,
    limiteDia: 100,
    limiteSemana: 500,
    status: 'Acelerado',
    ...sobrescrever,
  }
}

function montarRelatorio(
  sobrescrever: Partial<RespostaRelatorioCompetencia> = {},
): RespostaRelatorioCompetencia {
  return {
    competencia: '2026-03',
    receitas: 8000,
    despesas: 4700,
    porCategoria: [
      {
        categoriaId: 'categoria-mercado',
        nome: 'Mercado',
        tipo: 'Despesa',
        total: 1200,
      },
    ],
    porConta: [{ contaId: 'conta-1', nome: 'Conta Corrente', total: 4700 }],
    mesAnterior: {
      competencia: '2026-02',
      receitas: 8000,
      despesas: 4000,
      variacaoPercentual: 0.15,
    },
    // A projeção do relatório é a mesma do mês (AD-4): o mês é crítico e tem base parcial.
    projecao: { ...montarProjecao().competencias[0], mesCritico: true, baseParcial: true },
    ...sobrescrever,
  }
}

function renderizar(competencia: string | null, titularId: string | null = null) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <FluxoCaixaPage competencia={competencia} titularId={titularId} />
    </QueryClientProvider>,
  )
}

describe('FluxoCaixaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.obterProjecao.mockResolvedValue(montarProjecao())
    apiMock.obterLimites.mockResolvedValue(montarLimites())
    apiMock.obterRelatorioCompetencia.mockResolvedValue(montarRelatorio())
  })

  it('busca a projeção com o horizonte padrão e exibe o mínimo devolvido pela API', async () => {
    renderizar('2026-03')

    await screen.findByTestId('fluxo-caixa-total')
    await waitFor(() =>
      expect(screen.getByTestId('fluxo-caixa-total')).toHaveTextContent(
        '12 competências projetadas',
      ),
    )
    expect(apiMock.obterProjecao).toHaveBeenCalledWith(12, null)

    // Saldo mínimo e competência do mínimo vêm prontos do backend.
    const valores = screen.getAllByTestId('money-text').map((elemento) => elemento.textContent ?? '')
    expect(valores.some((texto) => texto.includes('2.400,00'))).toBe(true)
    expect(screen.getAllByText('04/2026').length).toBeGreaterThan(0)
  })

  it('troca o horizonte e consulta a API com o novo valor', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await screen.findByTestId('fluxo-caixa-total')
    await usuario.selectOptions(screen.getByLabelText('Horizonte'), '24')

    await waitFor(() => expect(apiMock.obterProjecao).toHaveBeenLastCalledWith(24, null))
  })

  it('exibe os limites com o pacing escrito e os percentuais da API', async () => {
    renderizar(null)

    const card = await screen.findByTestId('limites-card')
    expect(within(card).getByTestId('pacing-badge')).toHaveTextContent('Acelerado')
    expect(within(card).getByText('78%')).toBeInTheDocument()
    expect(within(card).getByText('50%')).toBeInTheDocument()

    // Dinheiro formatado pelo Intl usa espaço não separável; comparar o conteúdo normalizado.
    const valores = within(card)
      .getAllByTestId('money-text')
      .map((elemento) => elemento.textContent ?? '')
    expect(valores).toHaveLength(4)
    expect(valores.some((texto) => texto.includes('2.000,00'))).toBe(true)
    expect(valores.some((texto) => texto.includes('1.560,00'))).toBe(true)
    expect(apiMock.obterLimites).toHaveBeenCalledWith(null, null)
  })

  it('usa a competência devolvida por /limites para buscar o relatório', async () => {
    renderizar(null)

    expect(await screen.findByTestId('relatorio-card')).toHaveTextContent('03/2026')
    expect(apiMock.obterRelatorioCompetencia).toHaveBeenCalledWith('2026-03', null)
  })

  it('propaga titularId selecionado e exibe detalhamento porTitular apenas no consolidado', async () => {
    apiMock.obterProjecao.mockResolvedValueOnce(
      montarProjecao({
        porTitular: [
          {
            titularId: 'tit-1',
            nome: 'Jean Muniz',
            ehProprio: true,
            competencias: [montarProjecao().competencias[0]],
            saldoMinimoProjetado: 2400,
            competenciaDoMinimo: '2026-04',
          },
        ],
      }),
    )

    const { unmount } = renderizar('2026-03', null)
    expect(await screen.findByText('Detalhamento por titular')).toBeInTheDocument()
    expect(screen.getByText('Jean Muniz')).toBeInTheDocument()
    unmount()

    renderizar('2026-03', 'tit-2')
    await waitFor(() => {
      expect(apiMock.obterProjecao).toHaveBeenLastCalledWith(12, 'tit-2')
      expect(apiMock.obterLimites).toHaveBeenLastCalledWith('2026-03', 'tit-2')
      expect(apiMock.obterRelatorioCompetencia).toHaveBeenLastCalledWith('2026-03', 'tit-2')
    })
    expect(screen.queryByText('Detalhamento por titular')).not.toBeInTheDocument()
  })

  it('mostra o comparativo com o mês anterior e os totais por categoria e conta', async () => {
    renderizar('2026-03')

    const card = await screen.findByTestId('relatorio-card')
    expect(card).toHaveTextContent('Mês anterior (02/2026)')
    expect(card).toHaveTextContent('Variação em relação ao mês anterior: 15%')
    expect(within(card).getByText('Mercado')).toBeInTheDocument()
    expect(within(card).getByText('Conta Corrente')).toBeInTheDocument()
    expect(card).toHaveTextContent('Mês crítico')
    expect(card).toHaveTextContent('Base parcial')
  })

  it('mostra o detalhe do ProblemDetails quando a projeção falha', async () => {
    apiMock.obterProjecao.mockRejectedValueOnce(
      toApiError(500, { title: 'Falha interna', detail: 'Não foi possível projetar o fluxo.' }),
    )

    renderizar('2026-03')

    expect(await screen.findByTestId('error-state')).toHaveTextContent(
      'Não foi possível projetar o fluxo.',
    )
    expect(screen.getByTestId('fluxo-caixa-total')).toHaveTextContent('Carregando…')
  })
})
