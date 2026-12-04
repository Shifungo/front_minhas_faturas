import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CompetenciaProvider } from '@/app/CompetenciaProvider'
import { MesesRoute } from '@/app/MesesRoute'
import { TitularProvider } from '@/app/TitularProvider'

const mocks = vi.hoisted(() => ({
  listarResumoCompetencias: vi.fn(),
  obterCobertura: vi.fn(),
  listarDocumentos: vi.fn(),
  obterDocumento: vi.fn(),
  listarContasAtivas: vi.fn(),
  listarRevisao: vi.fn(),
  listarTransacoes: vi.fn(),
  listarRecorrenciasParaVinculo: vi.fn(),
  obterResumoRecorrenciasMes: vi.fn(),
  obterCatalogo: vi.fn(),
}))

vi.mock('@/features/ingestao/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/ingestao/api')>()
  return {
    ...original,
    listarResumoCompetencias: mocks.listarResumoCompetencias,
    obterCobertura: mocks.obterCobertura,
    listarDocumentos: mocks.listarDocumentos,
    obterDocumento: mocks.obterDocumento,
    listarContasAtivas: mocks.listarContasAtivas,
  }
})

vi.mock('@/features/revisao/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/revisao/api')>()
  return {
    ...original,
    listarRevisao: mocks.listarRevisao,
  }
})

vi.mock('@/features/transacoes/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/transacoes/api')>()
  return {
    ...original,
    listarTransacoes: mocks.listarTransacoes,
    listarRecorrenciasParaVinculo: mocks.listarRecorrenciasParaVinculo,
  }
})

vi.mock('@/features/recorrencias/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/recorrencias/api')>()
  return {
    ...original,
    obterResumoRecorrenciasMes: mocks.obterResumoRecorrenciasMes,
  }
})

vi.mock('@/lib/api/catalogo', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/catalogo')>()
  return {
    ...original,
    obterCatalogo: mocks.obterCatalogo,
  }
})

function renderMeses(url = '/meses?competencia=2026-12') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[url]}>
        <CompetenciaProvider>
          <TitularProvider>
            <MesesRoute />
          </TitularProvider>
        </CompetenciaProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('MesesRoute (hub Mês a mês)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()

    mocks.listarResumoCompetencias.mockResolvedValue({
      competenciaAtual: '2026-12',
      itens: [
        {
          competencia: '2026-12',
          cobertura: 0.5,
          contasEsperadas: 2,
          contasRecebidas: 1,
          contasFaltantes: 1,
          contasDispensadas: 0,
          qtdDocumentos: 1,
          qtdDocumentosDivergentes: 0,
          qtdTransacoes: 12,
          qtdRevisaoPendente: 3,
          qtdAlertasAbertos: 0,
          qtdTransacoesIgnoradas: 2,
          statusMes: 'Pendente',
        },
        {
          competencia: '2026-11',
          cobertura: 1,
          contasEsperadas: 2,
          contasRecebidas: 2,
          contasFaltantes: 0,
          contasDispensadas: 0,
          qtdDocumentos: 2,
          qtdDocumentosDivergentes: 0,
          qtdTransacoes: 25,
          qtdRevisaoPendente: 0,
          qtdAlertasAbertos: 0,
          statusMes: 'Completo',
        },
      ],
    })

    mocks.obterCobertura.mockResolvedValue({
      competencia: '2026-12',
      cobertura: 0.5,
      esperados: [
        { contaId: 'c1', nome: 'Cartão Inter', documentoId: 'doc-1' },
        { contaId: 'c2', nome: 'Conta Itaú', documentoId: null },
      ],
      recebidos: [{ contaId: 'c1', nome: 'Cartão Inter', documentoId: 'doc-1' }],
      faltantes: [{ contaId: 'c2', nome: 'Conta Itaú', documentoId: null }],
    })

    mocks.listarContasAtivas.mockResolvedValue([])
    mocks.listarDocumentos.mockResolvedValue({
      itens: [
        {
          id: 'doc-1',
          contaId: 'c1',
          contaNome: 'Cartão Inter',
          tipo: 'Fatura',
          competencia: '2026-12',
          status: 'AguardandoRevisao',
          valorTotal: 1500,
          somaItens: 1500,
          diferencaItens: 0,
          temDivergencia: false,
          dataVencimento: '2026-12-10',
          origemArquivo: 'Upload',
          confiancaGlobal: 0.98,
          qtdTransacoes: 12,
          arquivoId: 'arq-1',
          arquivoNomeOriginal: 'inter-2026-12.pdf',
          criadoEm: '2026-12-01T10:00:00Z',
          atualizadoEm: '2026-12-01T10:00:00Z',
        },
      ],
      pagina: 1,
      tamanhoPagina: 20,
      total: 1,
    })

    mocks.obterDocumento.mockResolvedValue({
      id: 'doc-1',
      contaId: 'c1',
      contaNome: 'Cartão Inter',
      tipo: 'Fatura',
      competencia: '2026-12',
      status: 'AguardandoRevisao',
      valorTotal: 1500,
      somaItens: 1500,
      diferencaItens: 0,
      temDivergencia: false,
      dataVencimento: '2026-12-10',
      origemArquivo: 'Upload',
      confiancaGlobal: 0.98,
      qtdTransacoes: 1,
      arquivoId: 'arq-1',
      arquivoNomeOriginal: 'inter-2026-12.pdf',
      criadoEm: '2026-12-01T10:00:00Z',
      atualizadoEm: '2026-12-01T10:00:00Z',
      transacoes: [],
    })

    mocks.listarRevisao.mockResolvedValue({
      competencia: '2026-12',
      total: 3,
      itens: [],
    })

    mocks.listarRecorrenciasParaVinculo.mockResolvedValue([])
    mocks.obterResumoRecorrenciasMes.mockResolvedValue({
      competencia: '2026-12',
      total: 0,
      pagas: 0,
      justificadas: 0,
      aguardandoDocumento: 0,
      ausentes: 0,
      valorAlterado: 0,
      pendentesJustificativa: 0,
      itens: [],
    })

    mocks.obterCatalogo.mockResolvedValue({
      contas: [],
      categorias: [],
      titulares: [],
    })

    mocks.listarTransacoes.mockResolvedValue({
      pagina: 1,
      tamanhoPagina: 20,
      total: 1,
      itens: [
        {
          id: 'tx-1',
          documentoId: 'doc-1',
          contaId: 'c1',
          contaNome: 'Cartão Inter',
          categoriaId: 'cat-1',
          categoriaNome: 'Mercado',
          compraId: null,
          parcelaId: null,
          competencia: '2026-12',
          dataCompra: '2026-12-02',
          estabelecimento: 'Supermercado Central',
          parcelaAtual: null,
          valor: -120.5,
          tipoTransacao: 'Compra',
          confianca: 0.95,
          revisaoStatus: 'AutoAprovado',
          origemTransacao: 'Extracao',
          criadoEm: '2026-12-02T10:00:00Z',
          atualizadoEm: '2026-12-02T10:00:00Z',
          contaContrapartidaId: null,
          contaContrapartidaNome: null,
          transacaoContrapartidaId: null,
        },
      ],
    })
  })

  it('exibe a faixa mês a mês, badge de revisão e permite trocar de mês', async () => {
    const usuario = userEvent.setup()
    renderMeses('/meses?competencia=2026-12')

    expect(await screen.findByTestId('mes-card-2026-12')).toHaveAttribute('aria-current', 'true')
    expect(screen.getByTestId('mes-card-2026-12')).toHaveTextContent('2 ignoradas')
    expect(screen.getByTestId('mes-card-2026-11')).toBeInTheDocument()
    expect(await screen.findByText('3')).toBeInTheDocument()

    await usuario.click(screen.getByTestId('mes-card-2026-11'))

    await waitFor(() => expect(mocks.listarDocumentos).toHaveBeenCalledWith(1, 20, '2026-11'))
  })

  it('abre transações filtradas por documento ao clicar em Ver transações', async () => {
    const usuario = userEvent.setup()
    renderMeses('/meses?competencia=2026-12')

    await usuario.click(await screen.findByRole('button', { name: 'Ver transações' }))

    await waitFor(() =>
      expect(mocks.listarTransacoes).toHaveBeenCalledWith({
        competencia: '2026-12',
        documentoId: 'doc-1',
        pagina: 1,
        tamanhoPagina: 20,
      }),
    )

    expect(await screen.findByTestId('filtro-documento-ativo')).toBeInTheDocument()
    expect(await screen.findByText('Supermercado Central')).toBeInTheDocument()
  })
})
