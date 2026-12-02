import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toApiError } from '@/lib/problem-details'
import type {
  RespostaChatConsultor,
  RespostaResumoDiario,
  RespostaSimulacaoCompra,
} from '@/features/consultor/api'
import { ConsultorPage } from '@/features/consultor/ConsultorPage'

/**
 * A tela fala com a API apenas por `@/features/consultor/api`. O mock mantém as
 * constantes do módulo e substitui só as quatro chamadas.
 */
const apiMock = vi.hoisted(() => ({
  obterResumoDiario: vi.fn(),
  simularCompra: vi.fn(),
  reproduzirSimulacao: vi.fn(),
  consultarAgente: vi.fn(),
}))

vi.mock('@/features/consultor/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/consultor/api')>()
  return { ...original, ...apiMock }
})

function montarResumo(sobrescrever: Partial<RespostaResumoDiario> = {}): RespostaResumoDiario {
  return {
    competencia: '2026-03',
    alertas: [
      {
        id: 'alerta-1',
        tipo: 'PacingAcelerado',
        severidade: 'Alta',
        competencia: '2026-03',
        referenciaId: 'referencia-1',
        mensagem: 'O gasto variável passou do esperado para o dia.',
        resolvido: false,
        criadoEm: '2026-03-18T12:00:00+00:00',
        resolvidoEm: null,
      },
    ],
    limites: {
      competencia: '2026-03',
      budgetVariavel: 2000,
      variavelReal: 1560,
      consumoPercentual: 0.78,
      esperadoPercentual: 0.5,
      limiteDia: 100,
      limiteSemana: 500,
      status: 'Acelerado',
    },
    pendenciasRevisao: 3,
    ...sobrescrever,
  }
}

function montarSimulacao(
  sobrescrever: Partial<RespostaSimulacaoCompra> = {},
): RespostaSimulacaoCompra {
  return {
    simulacaoId: 'simulacao-1',
    veredito: 'Apertado',
    mesesCriticos: ['2026-05'],
    saldoMinimoProjetado: 320.5,
    comprometimentoRenda: 0.34,
    alternativas: [
      {
        tipo: 'MenosParcelas',
        valorTotal: 4800,
        numParcelas: 6,
        competenciaInicio: '2026-03',
        veredito: 'Viavel',
        saldoMinimoProjetado: 410,
        comprometimentoRenda: 0.22,
      },
    ],
    parecer: 'Parecer explicativo gerado pela IA sobre os números do motor.',
    fontes: ['projecao:2026-03'],
    ...sobrescrever,
  }
}

function montarChat(sobrescrever: Partial<RespostaChatConsultor> = {}): RespostaChatConsultor {
  return {
    consultaId: 'consulta-1',
    resposta: 'Sim, cabe no orçamento se você adiar um mês.',
    ferramentasUsadas: ['obter_limites', 'obter_projecao'],
    fontes: ['limites:2026-03'],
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
      <ConsultorPage competencia={competencia} />
    </QueryClientProvider>,
  )
}

describe('ConsultorPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.obterResumoDiario.mockResolvedValue(montarResumo())
    apiMock.simularCompra.mockResolvedValue(montarSimulacao())
    apiMock.reproduzirSimulacao.mockResolvedValue(montarSimulacao({ veredito: 'Viavel' }))
    apiMock.consultarAgente.mockResolvedValue(montarChat())
  })

  it('mostra o resumo diário devolvido pela API, com alertas e limites', async () => {
    renderizar('2026-03')

    const card = await screen.findByTestId('resumo-diario-card')
    expect(card).toHaveTextContent('Resumo diário de 03/2026')
    expect(within(card).getByTestId('resumo-diario-pendencias')).toHaveTextContent(
      '3 pendências de revisão.',
    )
    expect(card).toHaveTextContent('Pacing acelerado')
    expect(card).toHaveTextContent('O gasto variável passou do esperado para o dia.')

    // O pacing vem escrito, nunca apenas pela cor.
    expect(within(card).getByText('Acelerado')).toBeInTheDocument()

    const valores = within(card)
      .getAllByTestId('money-text')
      .map((elemento) => elemento.textContent ?? '')
    expect(valores.some((texto) => texto.includes('2.000,00'))).toBe(true)
    expect(valores.some((texto) => texto.includes('1.560,00'))).toBe(true)
    expect(apiMock.obterResumoDiario).toHaveBeenCalled()
  })

  it('envia a simulação com os valores do formulário e mostra veredito e alternativas', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await screen.findByTestId('resumo-diario-card')

    await usuario.type(screen.getByLabelText('Valor total'), '4800')
    await usuario.type(screen.getByLabelText('Parcelas'), '12')
    await usuario.click(screen.getByRole('button', { name: /Simular compra/i }))

    await waitFor(() =>
      expect(apiMock.simularCompra).toHaveBeenCalledWith({
        descricao: null,
        valorTotal: 4800,
        numParcelas: 12,
        competenciaInicio: '2026-03',
      }),
    )

    const card = await screen.findByTestId('simulacao-card')
    expect(within(card).getByTestId('simulacao-veredito')).toHaveTextContent('Apertado')
    expect(card).toHaveTextContent('05/2026')
    expect(card).toHaveTextContent('Parecer explicativo gerado pela IA')
    expect(within(card).getByTestId('simulacao-alternativas')).toHaveTextContent('Menos parcelas')
    expect(card).toHaveTextContent('projecao:2026-03')
  })

  it('reproduz o veredito pela simulação gravada quando o usuário pede', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await usuario.type(await screen.findByLabelText('Valor total'), '4800')
    await usuario.type(screen.getByLabelText('Parcelas'), '12')
    await usuario.click(screen.getByRole('button', { name: /Simular compra/i }))

    await screen.findByTestId('simulacao-card')
    await usuario.click(screen.getByRole('button', { name: /Reproduzir veredito/i }))

    await waitFor(() => expect(apiMock.reproduzirSimulacao).toHaveBeenCalledWith('simulacao-1'))
    await waitFor(() =>
      expect(screen.getByTestId('simulacao-veredito')).toHaveTextContent('Viável'),
    )
  })

  it('exibe o detail do ProblemDetails quando a simulação é rejeitada', async () => {
    const usuario = userEvent.setup()
    apiMock.simularCompra.mockRejectedValueOnce(
      toApiError(422, {
        title: 'Requisição inválida',
        detail: 'O número de parcelas deve ser maior que zero.',
      }),
    )

    renderizar('2026-03')

    await usuario.type(await screen.findByLabelText('Valor total'), '4800')
    await usuario.type(screen.getByLabelText('Parcelas'), '12')
    await usuario.click(screen.getByRole('button', { name: /Simular compra/i }))

    expect(await screen.findByTestId('consultor-erro')).toHaveTextContent(
      'O número de parcelas deve ser maior que zero.',
    )
    expect(screen.queryByTestId('simulacao-card')).not.toBeInTheDocument()
  })

  it('envia a pergunta do chat e mostra a resposta com ferramentas e fontes', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await usuario.type(
      await screen.findByLabelText('Sua pergunta'),
      'Posso comprar uma bicicleta em 10 vezes?',
    )
    await usuario.click(screen.getByRole('button', { name: /Perguntar/i }))

    await waitFor(() =>
      expect(apiMock.consultarAgente).toHaveBeenCalledWith({
        pergunta: 'Posso comprar uma bicicleta em 10 vezes?',
        contexto: '2026-03',
      }),
    )

    const historico = await screen.findByTestId('chat-historico')
    expect(historico).toHaveTextContent('Sim, cabe no orçamento se você adiar um mês.')
    expect(historico).toHaveTextContent('Ferramentas: obter_limites, obter_projecao')
    expect(historico).toHaveTextContent('Fontes: limites:2026-03')
  })

  it('mantém as outras seções utilizáveis quando o resumo diário está indisponível', async () => {
    apiMock.obterResumoDiario.mockRejectedValue(
      toApiError(503, {
        title: 'Dependência indisponível',
        detail: 'O serviço de consultoria está fora do ar.',
      }),
    )

    renderizar('2026-03')

    expect(await screen.findByTestId('error-state')).toHaveTextContent(
      'O serviço de consultoria está fora do ar.',
    )
    expect(screen.getByRole('button', { name: /Tentar novamente/i })).toBeInTheDocument()
    expect(screen.getByTestId('chat-consultor')).toBeInTheDocument()
    expect(screen.getByLabelText('Valor total')).toBeInTheDocument()
  })
})
