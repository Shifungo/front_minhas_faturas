import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toApiError } from '@/lib/problem-details'
import type {
  LancamentoTemporarioResposta,
  RespostaConciliacao,
  SugestaoConciliacao,
} from '@/features/conciliacao/api'
import { ConciliacaoPage } from '@/features/conciliacao/ConciliacaoPage'

/** Toda a rede da tela passa por `@/features/conciliacao/api`. */
const apiMock = vi.hoisted(() => ({
  listarSugestoes: vi.fn(),
  listarLancamentosPendentes: vi.fn(),
  confirmarConciliacao: vi.fn(),
  reverterConciliacao: vi.fn(),
  fecharCompetencia: vi.fn(),
}))

vi.mock('@/features/conciliacao/api', () => apiMock)

const COMPONENTES = {
  exatidaoValor: 0.9,
  similaridadeTexto: 0.7,
  proximidadeData: 0.75,
}

function montarLancamento(
  sobrescrever: Partial<LancamentoTemporarioResposta> = {},
): LancamentoTemporarioResposta {
  return {
    id: 'lancamento-1',
    contaId: 'conta-1',
    categoriaId: 'categoria-mercado',
    data: '2026-03-05',
    competencia: '2026-03',
    valor: 89.9,
    estabelecimento: 'Mercado',
    formaPagamento: null,
    observacao: null,
    status: 'Sugerido',
    transacaoId: 'transacao-1',
    documentoId: 'documento-1',
    score: 0.78,
    componentes: COMPONENTES,
    conciliadoEm: null,
    criadoEm: '2026-03-05T12:00:00Z',
    atualizadoEm: '2026-03-05T12:00:00Z',
    ...sobrescrever,
  }
}

function montarSugestao(): SugestaoConciliacao {
  return {
    lancamentoId: 'lancamento-1',
    transacaoId: 'transacao-1',
    score: 0.78,
    componentes: COMPONENTES,
    lancamento: montarLancamento(),
    transacao: {
      id: 'transacao-1',
      documentoId: 'documento-1',
      contaId: 'conta-1',
      dataCompra: '2026-03-05',
      estabelecimento: 'Mercado',
      valor: 89.9,
      competencia: '2026-03',
    },
  }
}

function montarConciliacao(): RespostaConciliacao {
  return {
    grupoId: 'grupo-1',
    transacaoId: 'transacao-1',
    score: 0.78,
    tipoMatch: 'Manual',
    diferencaValor: 0,
    justificativa: null,
    executadoEm: '2026-03-05T12:00:00Z',
    componentes: COMPONENTES,
    lancamentos: [montarLancamento({ status: 'Conciliado' })],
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
      <ConciliacaoPage competencia={competencia} />
    </QueryClientProvider>,
  )
}

describe('ConciliacaoPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.listarSugestoes.mockResolvedValue({ competencia: '2026-03', itens: [montarSugestao()] })
    apiMock.listarLancamentosPendentes.mockResolvedValue([])
    apiMock.confirmarConciliacao.mockResolvedValue(montarConciliacao())
    apiMock.reverterConciliacao.mockResolvedValue({
      grupoId: 'grupo-1',
      lancamentosLibertados: 1,
    })
    apiMock.fecharCompetencia.mockResolvedValue({
      competencia: '2026-03',
      naoLocalizados: 2,
      alertasGerados: 1,
    })
  })

  it('mostra as duas pontas da sugestão com o score devolvido pela API', async () => {
    renderizar('2026-03')

    expect(await screen.findByText('Score 78%')).toBeInTheDocument()
    expect(screen.getAllByText('Mercado').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByTestId('conciliacao-total')).toHaveTextContent('1 sugestão pendente')
    expect(apiMock.listarSugestoes).toHaveBeenCalledWith('2026-03')
  })

  it('confirma a sugestão e libera a reversão do grupo devolvido', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await usuario.click(await screen.findByRole('button', { name: 'Confirmar conciliação' }))

    await waitFor(() =>
      expect(apiMock.confirmarConciliacao).toHaveBeenCalledWith({
        lancamentoIds: ['lancamento-1'],
        transacaoId: 'transacao-1',
        justificativa: null,
      }),
    )
    expect(await screen.findByText('Conciliação confirmada com score 78%.')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Reverter conciliação de Mercado' }),
    ).toBeInTheDocument()
  })

  it('agrupa outros lançamentos e envia a justificativa informada', async () => {
    apiMock.listarLancamentosPendentes.mockResolvedValue([
      montarLancamento({ status: 'Pendente', transacaoId: null, score: null, componentes: null }),
      montarLancamento({
        id: 'lancamento-2',
        estabelecimento: 'Farmácia',
        valor: 10,
        data: '2026-03-06',
        status: 'Pendente',
        transacaoId: null,
        score: null,
        componentes: null,
      }),
    ])

    const usuario = userEvent.setup()
    renderizar('2026-03')

    await usuario.click(await screen.findByRole('button', { name: 'Agrupar outros lançamentos' }))
    const caixas = await screen.findAllByRole('checkbox')
    expect(caixas).toHaveLength(1)
    await usuario.click(caixas[0])
    await usuario.type(screen.getByLabelText('Justificativa (opcional)'), 'Compra dividida')
    await usuario.click(screen.getByRole('button', { name: 'Confirmar conciliação' }))

    await waitFor(() =>
      expect(apiMock.confirmarConciliacao).toHaveBeenCalledWith({
        lancamentoIds: ['lancamento-1', 'lancamento-2'],
        transacaoId: 'transacao-1',
        justificativa: 'Compra dividida',
      }),
    )
  })

  it('reverte o grupo confirmado e informa quantos lançamentos voltaram para Pendente', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await usuario.click(await screen.findByRole('button', { name: 'Confirmar conciliação' }))
    await usuario.click(
      await screen.findByRole('button', { name: 'Reverter conciliação de Mercado' }),
    )

    await waitFor(() => expect(apiMock.reverterConciliacao).toHaveBeenCalledWith('grupo-1'))
    expect(
      await screen.findByText('Conciliação revertida: 1 lançamento voltou para Pendente.'),
    ).toBeInTheDocument()
  })

  it('fecha a competência exibida e mostra o resultado devolvido pela API', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await usuario.click(await screen.findByRole('button', { name: 'Fechar competência' }))

    await waitFor(() =>
      expect(apiMock.fecharCompetencia).toHaveBeenCalledWith({ competencia: '2026-03' }),
    )
    expect(
      await screen.findByText(/fechada: 2 lançamento\(s\) sem par e 1 alerta\(s\) gerado\(s\)\./),
    ).toBeInTheDocument()
  })

  it('exibe o detail do ProblemDetails quando o conflito chega da API', async () => {
    apiMock.confirmarConciliacao.mockRejectedValue(
      toApiError(409, {
        title: 'Conflict',
        detail: 'Lançamento já pertence a um grupo conciliado.',
      }),
    )

    const usuario = userEvent.setup()
    renderizar('2026-03')

    await usuario.click(await screen.findByRole('button', { name: 'Confirmar conciliação' }))

    expect(
      await screen.findByText('Lançamento já pertence a um grupo conciliado.'),
    ).toBeInTheDocument()
  })

  it('degrada para EmptyState quando não há sugestões na competência', async () => {
    apiMock.listarSugestoes.mockResolvedValue({ competencia: '2026-03', itens: [] })

    renderizar('2026-03')

    expect(await screen.findByTestId('empty-state')).toBeInTheDocument()
    expect(screen.getByTestId('conciliacao-total')).toHaveTextContent('0 sugestões pendentes')
  })
})
