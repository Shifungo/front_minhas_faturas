import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toApiError } from '@/lib/problem-details'
import type { AlertaResposta } from '@/features/alertas/api'
import { AlertasPage } from '@/features/alertas/AlertasPage'

/**
 * A tela fala com a API por `@/features/alertas/api`. O mock preserva as
 * constantes do módulo e troca apenas as funções de rede.
 */
const apiMock = vi.hoisted(() => ({
  listarAlertas: vi.fn(),
  resolverAlerta: vi.fn(),
  gerarAlertas: vi.fn(),
}))

vi.mock('@/features/alertas/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/alertas/api')>()
  return {
    ...original,
    listarAlertas: apiMock.listarAlertas,
    resolverAlerta: apiMock.resolverAlerta,
    gerarAlertas: apiMock.gerarAlertas,
  }
})

function montarAlerta(sobrescrever: Partial<AlertaResposta> = {}): AlertaResposta {
  return {
    id: 'alerta-1',
    tipo: 'PacingAcelerado',
    severidade: 'Alta',
    competencia: '2026-03',
    referenciaId: 'referencia-1',
    mensagem: 'O ritmo de gastos está acima do previsto para a competência.',
    resolvido: false,
    criadoEm: '2026-03-20T12:00:00+00:00',
    resolvidoEm: null,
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
      <AlertasPage competencia={competencia} />
    </QueryClientProvider>,
  )
}

describe('AlertasPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.listarAlertas.mockResolvedValue({ total: 1, itens: [montarAlerta()] })
    apiMock.resolverAlerta.mockResolvedValue(montarAlerta({ resolvido: true }))
    apiMock.gerarAlertas.mockResolvedValue({ gerados: 2, ignorados: 1 })
  })

  it('lista os alertas da competência com o total e a severidade', async () => {
    renderizar('2026-03')

    const lista = await screen.findByTestId('alertas-lista')
    expect(apiMock.listarAlertas).toHaveBeenCalledWith({ competencia: '2026-03' })

    const linha = within(lista).getByTestId('alerta-linha')
    expect(linha).toHaveTextContent('Pacing acelerado')
    expect(linha).toHaveTextContent('Alta')
    expect(linha).toHaveTextContent('03/2026')
    expect(screen.getByTestId('alertas-total')).toHaveTextContent('1 alerta')
  })

  it('resolve um alerta aberto', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    const lista = await screen.findByTestId('alertas-lista')
    await usuario.click(within(lista).getByRole('button', { name: 'Resolver' }))

    await waitFor(() => expect(apiMock.resolverAlerta).toHaveBeenCalledWith('alerta-1'))
    expect(await screen.findByText('Alerta resolvido.')).toBeInTheDocument()
  })

  it('não oferece resolução para alerta já resolvido', async () => {
    apiMock.listarAlertas.mockResolvedValue({
      total: 1,
      itens: [
        montarAlerta({
          resolvido: true,
          resolvidoEm: '2026-03-21T09:30:00+00:00',
        }),
      ],
    })

    renderizar('2026-03')

    const lista = await screen.findByTestId('alertas-lista')
    expect(within(lista).queryByRole('button', { name: 'Resolver' })).not.toBeInTheDocument()
    expect(within(lista).getByText(/Resolvido em/)).toBeInTheDocument()
  })

  it('pede uma nova geração e mostra o resumo devolvido pela API', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await screen.findByTestId('alertas-lista')
    await usuario.click(screen.getByRole('button', { name: 'Gerar alertas' }))

    expect(
      await screen.findByText('Geração concluída: 2 gerados e 1 ignorados.'),
    ).toBeInTheDocument()
    expect(apiMock.gerarAlertas).toHaveBeenCalledTimes(1)
  })

  it('mostra o problem detail quando a API recusa a ação', async () => {
    const usuario = userEvent.setup()
    apiMock.resolverAlerta.mockRejectedValue(
      toApiError(409, { detail: 'O alerta já foi resolvido.' }),
    )

    renderizar('2026-03')

    const lista = await screen.findByTestId('alertas-lista')
    await usuario.click(within(lista).getByRole('button', { name: 'Resolver' }))

    const erro = await screen.findByTestId('alertas-erro')
    expect(erro).toHaveTextContent('O alerta já foi resolvido.')
  })

  it('envia a situação escolhida no filtro', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await screen.findByTestId('alertas-lista')
    await usuario.selectOptions(screen.getByLabelText('Situação'), 'resolvido')

    await waitFor(() =>
      expect(apiMock.listarAlertas).toHaveBeenLastCalledWith({
        competencia: '2026-03',
        situacao: 'resolvido',
      }),
    )
  })
})
