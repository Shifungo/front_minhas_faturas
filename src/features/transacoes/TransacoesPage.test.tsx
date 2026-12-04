import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Catalogo } from '@/lib/api/catalogo'
import { toApiError } from '@/lib/problem-details'
import type { TransacaoResposta } from '@/features/transacoes/api'
import { TransacoesPage } from '@/features/transacoes/TransacoesPage'

const apiMock = vi.hoisted(() => ({
  listarTransacoes: vi.fn(),
  editarTransacao: vi.fn(),
  listarRecorrenciasParaVinculo: vi.fn(),
  criarRecorrenciaDaTransacao: vi.fn(),
  obterCatalogo: vi.fn(),
}))

vi.mock('@/features/transacoes/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/transacoes/api')>()
  return {
    ...original,
    listarTransacoes: apiMock.listarTransacoes,
    editarTransacao: apiMock.editarTransacao,
    listarRecorrenciasParaVinculo: apiMock.listarRecorrenciasParaVinculo,
    criarRecorrenciaDaTransacao: apiMock.criarRecorrenciaDaTransacao,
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
        id: 'conta-santander',
        nome: 'Santander CC',
        tipo: 'ContaCorrente',
        cor: '#dc2626',
        geraFaturaMensal: false,
        titularId: 'titular-1',
      },
      {
        id: 'conta-inter',
        nome: 'Inter CC',
        tipo: 'ContaCorrente',
        cor: '#f97316',
        geraFaturaMensal: false,
        titularId: 'titular-1',
      },
      {
        id: 'conta-cartao',
        nome: 'Santander Visa',
        tipo: 'CartaoCredito',
        cor: '#991b1b',
        geraFaturaMensal: true,
        titularId: 'titular-1',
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
        nome: 'Transferência',
        tipo: 'Transferencia',
        categoriaPaiId: null,
        essencial: false,
        sistema: true,
        cor: '#64748b',
      },
    ],
    titulares: [],
  }
}

function montarTransacao(sobrescrever: Partial<TransacaoResposta> = {}): TransacaoResposta {
  return {
    id: 'tx-1',
    documentoId: 'documento-1',
    contaId: 'conta-santander',
    contaNome: 'Santander CC',
    categoriaId: 'categoria-1',
    categoriaNome: 'Mercado',
    compraId: null,
    parcelaId: null,
    competencia: '2026-09',
    dataCompra: '2026-09-30',
    estabelecimento: 'Supermercado São Judas',
    parcelaAtual: null,
    valor: -69.01,
    tipoTransacao: 'Compra',
    confianca: 0.96,
    revisaoStatus: 'AutoAprovado',
    origemTransacao: 'Extracao',
    criadoEm: '2026-09-30T12:00:00+00:00',
    atualizadoEm: '2026-09-30T12:00:00+00:00',
    contaContrapartidaId: null,
    contaContrapartidaNome: null,
    transacaoContrapartidaId: null,
    ignoradaEmCalculos: false,
    motivoIgnorada: null,
    ignoradaEm: null,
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
  const botao = await screen.findByRole('button', { name: `Detalhe de ${estabelecimento}` })
  await usuario.click(botao)
  return screen.findByTestId('transacao-detalhe')
}

describe('TransacoesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.obterCatalogo.mockResolvedValue(montarCatalogo())
    apiMock.listarTransacoes.mockResolvedValue({
      pagina: 1,
      tamanhoPagina: 20,
      total: 2,
      itens: [
        montarTransacao(),
        montarTransacao({
          id: 'tx-2',
          estabelecimento: 'PIX ENVIADO Jean Carlos Muniz',
          categoriaId: 'categoria-2',
          categoriaNome: 'Transferência',
          valor: -2250,
          contaContrapartidaId: 'conta-inter',
          contaContrapartidaNome: 'Inter CC',
          transacaoContrapartidaId: 'tx-3',
          revisaoStatus: 'Pendente',
        }),
      ],
    })
    apiMock.editarTransacao.mockResolvedValue(
      montarTransacao({ nomeExibicao: 'Mercado Atualizado' }),
    )
    apiMock.listarRecorrenciasParaVinculo.mockResolvedValue([])
  })

  it('lista as transações e exibe o fluxo origem -> destino quando há contrapartida', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-09')

    expect(await screen.findByText('Supermercado São Judas')).toBeTruthy()
    expect(screen.getByText('Santander CC → Inter CC')).toBeTruthy()
    expect(screen.getByTestId('transacoes-total').textContent).toBe('2 transações')
    expect(apiMock.listarTransacoes).toHaveBeenCalledWith({
      competencia: '2026-09',
      pagina: 1,
      tamanhoPagina: 20,
    })

    const detalhe = await abrirDetalhe(usuario, 'PIX ENVIADO Jean Carlos Muniz')
    expect(within(detalhe).getByText('Santander CC → Inter CC')).toBeTruthy()
    expect(within(detalhe).getByText('documento-1')).toBeTruthy()
    expect(within(detalhe).getByText('96%')).toBeTruthy()
  })

  it('envia edição de estabelecimento, categoria e conta de contrapartida', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-09')

    const detalhe = await abrirDetalhe(usuario, 'Supermercado São Judas')
    const campoEstabelecimento = within(detalhe).getByLabelText('Estabelecimento (nome de exibição)')

    await usuario.clear(campoEstabelecimento)
    await usuario.type(campoEstabelecimento, 'Mercado Atualizado')
    await usuario.selectOptions(within(detalhe).getByLabelText('Categoria'), 'categoria-2')
    await usuario.selectOptions(
      within(detalhe).getByLabelText('Conta de contrapartida'),
      'conta-cartao',
    )
    await usuario.click(within(detalhe).getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() => {
      expect(apiMock.editarTransacao).toHaveBeenCalledWith('tx-1', {
        categoriaId: 'categoria-2',
        estabelecimento: 'Mercado Atualizado',
        nomeExibicao: 'Mercado Atualizado',
        limparNomeExibicao: false,
        aplicarFuturas: false,
        escopoGlobal: false,
        aplicarAnteriores: false,
        limparContrapartida: false,
        contaContrapartidaId: 'conta-cartao',
        limparRecorrencia: false,
      })
    })

    expect(await screen.findByText('Transação atualizada.')).toBeTruthy()
  })

  it('envia limparContrapartida ao remover uma contrapartida existente', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-09')

    const detalhe = await abrirDetalhe(usuario, 'PIX ENVIADO Jean Carlos Muniz')
    await usuario.selectOptions(within(detalhe).getByLabelText('Conta de contrapartida'), '')
    await usuario.click(within(detalhe).getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() => {
      expect(apiMock.editarTransacao).toHaveBeenCalledWith('tx-2', {
        categoriaId: 'categoria-2',
        estabelecimento: 'PIX ENVIADO Jean Carlos Muniz',
        nomeExibicao: 'PIX ENVIADO Jean Carlos Muniz',
        limparNomeExibicao: false,
        aplicarFuturas: false,
        escopoGlobal: false,
        aplicarAnteriores: false,
        limparContrapartida: true,
        limparRecorrencia: false,
      })
    })
  })

  it('mostra o detalhe do problema quando a API recusa a edição', async () => {
    const usuario = userEvent.setup()
    apiMock.editarTransacao.mockRejectedValue(
      toApiError(422, { detail: 'A conta de contrapartida deve ser diferente da conta da transação.' }),
    )
    renderizar('2026-09')

    const detalhe = await abrirDetalhe(usuario, 'Supermercado São Judas')
    await usuario.click(within(detalhe).getByRole('button', { name: 'Salvar alterações' }))

    const erro = await screen.findByTestId('transacoes-erro')
    expect(
      within(erro).getByText(
        'A conta de contrapartida deve ser diferente da conta da transação.',
      ),
    ).toBeTruthy()
  })

  it('refaz a consulta com o status de revisão escolhido no filtro', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-09')

    await screen.findByText('Supermercado São Judas')
    await usuario.selectOptions(screen.getByLabelText('Filtrar por revisão'), 'Pendente')

    await waitFor(() => {
      expect(apiMock.listarTransacoes).toHaveBeenLastCalledWith({
        competencia: '2026-09',
        revisao: 'Pendente',
        pagina: 1,
        tamanhoPagina: 20,
      })
    })
  })

  it('envia PATCH ao ignorar transação com motivo e escopos pelo diálogo', async () => {
    const usuario = userEvent.setup()
    apiMock.editarTransacao.mockResolvedValue(
      montarTransacao({
        ignoradaEmCalculos: true,
        motivoIgnorada: 'Pagamento da fatura anterior',
        ignoradaEm: '2026-12-03T18:00:00+00:00',
      }),
    )
    renderizar('2026-09')

    const botaoIgnorar = await screen.findByRole('button', {
      name: 'Ignorar Supermercado São Judas nos cálculos',
    })
    await usuario.click(botaoIgnorar)

    const dialogo = await screen.findByTestId('transacao-ignorar-dialogo')
    await usuario.type(
      within(dialogo).getByLabelText('Motivo (opcional)'),
      'Pagamento da fatura anterior',
    )
    await usuario.click(
      within(dialogo).getByLabelText('Aplicar nas próximas transações deste estabelecimento'),
    )
    await usuario.click(
      within(dialogo).getByLabelText('Aplicar também nas transações já importadas'),
    )
    await usuario.selectOptions(within(dialogo).getByLabelText('Escopo da regra'), 'global')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Ignorar nos cálculos' }))

    await waitFor(() => {
      expect(apiMock.editarTransacao).toHaveBeenCalledWith('tx-1', {
        limparContrapartida: false,
        limparNomeExibicao: false,
        limparRecorrencia: false,
        aplicarFuturas: true,
        escopoGlobal: true,
        aplicarAnteriores: true,
        ignoradaEmCalculos: true,
        motivoIgnorada: 'Pagamento da fatura anterior',
      })
    })

    expect(await screen.findByText('Transação ignorada nos cálculos.')).toBeTruthy()
  })

  it('exibe selo na linha ignorada e reativa pelo diálogo limpando motivo', async () => {
    const usuario = userEvent.setup()
    apiMock.listarTransacoes.mockResolvedValue({
      pagina: 1,
      tamanhoPagina: 20,
      total: 1,
      itens: [
        montarTransacao({
          id: 'tx-pgto',
          estabelecimento: 'PAGAMENTO ON LINE',
          valor: -1323.56,
          ignoradaEmCalculos: true,
          motivoIgnorada: 'Pagamento da fatura anterior',
          ignoradaEm: '2026-12-03T18:00:00+00:00',
        }),
      ],
    })
    apiMock.editarTransacao.mockResolvedValue(
      montarTransacao({
        id: 'tx-pgto',
        estabelecimento: 'PAGAMENTO ON LINE',
        ignoradaEmCalculos: false,
        motivoIgnorada: null,
        ignoradaEm: null,
      }),
    )

    renderizar('2026-09')

    const selo = await screen.findByTestId('transacao-badge-ignorada')
    expect(selo).toHaveAttribute('title', 'Pagamento da fatura anterior')

    await usuario.click(
      screen.getByRole('button', { name: 'Reativar PAGAMENTO ON LINE nos cálculos' }),
    )
    const dialogo = await screen.findByTestId('transacao-ignorar-dialogo')
    expect(within(dialogo).getByText('Pagamento da fatura anterior')).toBeTruthy()

    await usuario.click(within(dialogo).getByRole('button', { name: 'Reativar nos cálculos' }))

    await waitFor(() => {
      expect(apiMock.editarTransacao).toHaveBeenCalledWith('tx-pgto', {
        limparContrapartida: false,
        limparNomeExibicao: false,
        limparRecorrencia: false,
        aplicarFuturas: false,
        escopoGlobal: false,
        aplicarAnteriores: false,
        ignoradaEmCalculos: false,
        motivoIgnorada: null,
      })
    })

    expect(await screen.findByText('Transação reativada nos cálculos.')).toBeTruthy()
  })

  it('envia filtro ignorada=true/false e ordena linhas pela coluna Valor', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-09')

    await screen.findByText('Supermercado São Judas')

    // Ordenação por Valor: -2250 vem antes de -69.01 no 1º clique (menor -> maior)
    const botaoOrdenarValor = screen.getByRole('button', { name: 'Valor' })
    await usuario.click(botaoOrdenarValor)

    const linhasAsc = screen.getAllByRole('row').slice(1)
    expect(within(linhasAsc[0]).getByText('PIX ENVIADO Jean Carlos Muniz')).toBeTruthy()
    expect(within(linhasAsc[1]).getByText('Supermercado São Judas')).toBeTruthy()

    await usuario.selectOptions(screen.getByLabelText('Filtrar por cálculos'), 'true')
    await waitFor(() => {
      expect(apiMock.listarTransacoes).toHaveBeenLastCalledWith({
        competencia: '2026-09',
        ignorada: true,
        pagina: 1,
        tamanhoPagina: 20,
      })
    })

    await usuario.selectOptions(screen.getByLabelText('Filtrar por cálculos'), 'false')
    await waitFor(() => {
      expect(apiMock.listarTransacoes).toHaveBeenLastCalledWith({
        competencia: '2026-09',
        ignorada: false,
        pagina: 1,
        tamanhoPagina: 20,
      })
    })
  })
})
