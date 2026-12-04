import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CompetenciaProvider } from '@/app/CompetenciaProvider'
import { HomePage } from '@/app/HomePage'
import { TitularProvider } from '@/app/TitularProvider'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { toApiError } from '@/lib/problem-details'

const mocks = vi.hoisted(() => ({
  obterUsuarioAtual: vi.fn(),
  encerrarSessao: vi.fn(),
  obterCatalogo: vi.fn(),
  obterLimites: vi.fn(),
  obterCobertura: vi.fn(),
  listarRevisao: vi.fn(),
  listarAlertas: vi.fn(),
}))

vi.mock('@/features/auth/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/auth/api')>()
  return {
    ...original,
    obterUsuarioAtual: mocks.obterUsuarioAtual,
    encerrarSessao: mocks.encerrarSessao,
  }
})

vi.mock('@/lib/api/catalogo', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/catalogo')>()
  return { ...original, obterCatalogo: mocks.obterCatalogo }
})

vi.mock('@/features/fluxo-caixa/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/fluxo-caixa/api')>()
  return { ...original, obterLimites: mocks.obterLimites }
})

vi.mock('@/features/ingestao/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/ingestao/api')>()
  return { ...original, obterCobertura: mocks.obterCobertura }
})

vi.mock('@/features/revisao/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/revisao/api')>()
  return { ...original, listarRevisao: mocks.listarRevisao }
})

vi.mock('@/features/alertas/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/alertas/api')>()
  return { ...original, listarAlertas: mocks.listarAlertas }
})

function renderHome(url = '/?competencia=2026-12') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[url]}>
        <AuthProvider>
          <CompetenciaProvider>
            <TitularProvider>
              <HomePage />
            </TitularProvider>
          </CompetenciaProvider>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('HomePage (visão geral financeira)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    mocks.obterUsuarioAtual.mockResolvedValue({
      usuarioId: 'u-1',
      email: 'dono@metagoal.local',
      nome: 'Jean',
    })
    mocks.obterCatalogo.mockResolvedValue({
      contas: [],
      categorias: [],
      titulares: [
        { id: 'tit-1', nome: 'Jean', ehProprio: true, ativo: true, observacao: null },
      ],
    })
    mocks.obterLimites.mockResolvedValue({
      competencia: '2026-12',
      budgetVariavel: 3000,
      variavelReal: 900,
      consumoPercentual: 0.3,
      esperadoPercentual: 0.4,
      limiteDia: 120,
      limiteSemana: 700,
      status: 'Abaixo',
    })
    mocks.obterCobertura.mockResolvedValue({
      competencia: '2026-12',
      cobertura: 0.5,
      esperados: [{ contaId: 'c1' }, { contaId: 'c2' }],
      recebidos: [{ contaId: 'c1' }],
      faltantes: [{ contaId: 'c2' }],
    })
    mocks.listarRevisao.mockResolvedValue({
      competencia: '2026-12',
      total: 3,
      itens: [],
    })
    mocks.listarAlertas.mockResolvedValue({
      total: 1,
      itens: [
        {
          id: 'al-1',
          tipo: 'DivergenciaFatura',
          severidade: 'Alta',
          competencia: '2026-12',
          referenciaId: 'doc-1',
          mensagem: 'Fatura com divergência de R$ 10,00',
          resolvido: false,
          criadoEm: '2026-12-02T10:00:00Z',
          resolvidoEm: null,
        },
      ],
    })
  })

  it('hidrata sessão via /api/eu (cookie HttpOnly) e exibe limites, cobertura, revisão e alertas', async () => {
    renderHome('/?competencia=2026-12&titularId=tit-1')

    expect(await screen.findByText('Abaixo do ritmo')).toBeInTheDocument()
    expect(screen.getByText('1 / 2')).toBeInTheDocument()
    expect(screen.getByText('Fatura com divergência de R$ 10,00')).toBeInTheDocument()
    expect(mocks.obterLimites).toHaveBeenCalledWith('2026-12', 'tit-1')
  })

  it('degrada apenas o card com erro sem derrubar o restante da visão geral', async () => {
    mocks.obterLimites.mockRejectedValueOnce(
      toApiError(500, { detail: 'Falha temporária nos limites.' }),
    )

    renderHome()

    expect(await screen.findByText('Falha temporária nos limites.')).toBeInTheDocument()
    expect(await screen.findByText('Fatura com divergência de R$ 10,00')).toBeInTheDocument()
  })
})
