import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Catalogo } from '@/lib/api/catalogo'
import { toApiError } from '@/lib/problem-details'
import type { TransacaoResposta } from '@/features/transacoes/api'
import { TransacoesPage } from '@/features/transacoes/TransacoesPage'

/**
 * A tela fala com a API por `@/features/transacoes/api` e com o catálogo por
 * `@/lib/api/catalogo`. Os mocks preservam as constantes dos módulos e trocam
 * só as funções de rede.
 */
const apiMock = vi.hoisted(() => ({
  listarTransacoes: vi.fn(),
  editarTransacao: vi.fn(),
  obterCatalogo: vi.fn(),
}))

vi.mock('@/features/transacoes/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/transacoes/api')>()
  return {
    ...original,
    listarTransacoes: apiMock.listarTransacoes,
    editarTransacao: apiMock.editarTransacao,
  }
})

vi.mock('@/lib/api/catalogo', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/catalogo')>()
  return { ...original, obterCatalogo: apiMock.obterCatalogo }
})

function montarCatalogo(): Catalogo {
  return {
    contas: [
      {
        id: 'conta-1',
        nome: 'Conta Corrente',
        tipo: 'ContaCorrente',
        cor: '#2563eb',
        geraFaturaMensal: false,
      },
    ],
    categorias: [
      {
        id: 'categoria-1',
        nome: 'Mercado',
        tipo: 'Despesa',
        categoriaPaiId: null,
        essencial: true,
        sistema: false,
        cor: '#16a34a',
      },
      {
        id: 'categoria-2',
        nome: 'Transporte',
        tipo: 'Despesa',
        categoriaPaiId: null,
        essencial: false,
        sistema: false,
        cor: '#f97316',
      },
    ],
  }
}

function montarTransacao(sobrescrever: Partial<TransacaoResposta> = {}): TransacaoResposta {
  return {
    id: 'lancamento-1',
    contaId: 'conta-1',
    categoriaId: 'categoria-1',
    data: '2026-03-12',
    competencia: '2026-03',
    valor: 150.5,
    estabelecimento: 'Padaria do Zé',
    formaPagamento: 'Pix',
    observacao: null,
    status: 'Pendente',
    transacaoId: null,
    documentoId: 'documento-1',
    score: 0.82,
    componentes: null,
    conciliadoEm: null,
    criadoEm: '2026-03-12T12:00:00+00:00',
    atualizadoEm: '2026-03-12T12:00:00+00:00',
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
      <TransacoesPage competencia={competencia} />
    </QueryClientProvider>,
  )
}

async function abrirDetalhe(usuario: ReturnType<typeof userEvent.setup>, estabelecimento: string) {
  // A tabela só existe depois que a consulta resolve; por isso o `findBy`.
  const botao = await screen.findByRole('button', { name: `Detalhe de ${estabelecimento}` })
  await usuario.click(botao)
  return screen.findByTestId('transacao-detalhe')
}

describe('TransacoesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.obterCatalogo.mockResolvedValue(montarCatalogo())
    apiMock.listarTransacoes.mockResolvedValue({
      total: 2,
      itens: [
        montarTransacao(),
        montarTransacao({
          id: 'lancamento-2',
          estabelecimento: 'Farmácia Popular',
          categoriaId: 'categoria-2',
          status: 'Conciliado',
          documentoId: null,
          score: null,
          conciliadoEm: '2026-03-13T09:30:00+00:00',
        }),
      ],
    })
    apiMock.editarTransacao.mockResolvedValue(montarTransacao({ estabelecimento: 'Padaria Nova' }))
  })

  it('lista as transações e mostra o detalhe com documento, score e conciliação', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    expect(await screen.findByText('Padaria do Zé')).toBeTruthy()
    expect(screen.getByText('Farmácia Popular')).toBeTruthy()
    expect(screen.getByTestId('transacoes-total').textContent).toBe('2 transações')
    expect(apiMock.listarTransacoes).toHaveBeenCalledWith({ competencia: '2026-03' })

    const detalhe = await abrirDetalhe(usuario, 'Padaria do Zé')

    expect(within(detalhe).getByText('documento-1')).toBeTruthy()
    expect(within(detalhe).getByText('82%')).toBeTruthy()
    expect(within(detalhe).getByText('Pix')).toBeTruthy()
    expect(within(detalhe).getByText('Ainda não conciliado')).toBeTruthy()
  })

  it('envia a edição de estabelecimento e categoria de um lançamento Pendente', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    const detalhe = await abrirDetalhe(usuario, 'Padaria do Zé')
    const campoEstabelecimento = within(detalhe).getByLabelText('Estabelecimento')

    await usuario.clear(campoEstabelecimento)
    await usuario.type(campoEstabelecimento, 'Padaria Nova')
    await usuario.selectOptions(within(detalhe).getByLabelText('Categoria'), 'categoria-2')
    await usuario.click(within(detalhe).getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() => {
      expect(apiMock.editarTransacao).toHaveBeenCalledWith('lancamento-1', {
        categoriaId: 'categoria-2',
        estabelecimento: 'Padaria Nova',
        formaPagamento: 'Pix',
        observacao: null,
      })
    })

    expect(await screen.findByText('Transação atualizada.')).toBeTruthy()
  })

  it('não oferece edição para lançamentos já conciliados', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    const detalhe = await abrirDetalhe(usuario, 'Farmácia Popular')

    expect(
      within(detalhe).getByText(
        'Somente lançamentos Pendente ou Sugerido podem ser editados; os demais devolvem conflito.',
      ),
    ).toBeTruthy()
    expect(within(detalhe).getByText('Sem documento vinculado')).toBeTruthy()
    expect(within(detalhe).getByText('Sem sugestão')).toBeTruthy()
    expect(within(detalhe).queryByRole('button', { name: 'Salvar alterações' })).toBeNull()
  })

  it('mostra o detalhe do problema quando a API recusa a edição', async () => {
    const usuario = userEvent.setup()
    apiMock.editarTransacao.mockRejectedValue(
      toApiError(409, { detail: 'Lançamento já conciliado não pode ser editado.' }),
    )
    renderizar('2026-03')

    const detalhe = await abrirDetalhe(usuario, 'Padaria do Zé')
    await usuario.click(within(detalhe).getByRole('button', { name: 'Salvar alterações' }))

    const erro = await screen.findByTestId('transacoes-erro')
    expect(within(erro).getByText('Lançamento já conciliado não pode ser editado.')).toBeTruthy()
  })

  it('refaz a consulta com o status escolhido no filtro', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-03')

    await screen.findByText('Padaria do Zé')
    await usuario.selectOptions(screen.getByLabelText('Filtrar por status'), 'Conciliado')

    await waitFor(() => {
      expect(apiMock.listarTransacoes).toHaveBeenLastCalledWith({
        competencia: '2026-03',
        status: 'Conciliado',
      })
    })
  })
})
