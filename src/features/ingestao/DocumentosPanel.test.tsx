import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DocumentosPanel } from '@/features/ingestao/DocumentosPanel'

const apiMock = vi.hoisted(() => ({
  listarDocumentos: vi.fn(),
  listarContasAtivas: vi.fn(),
  editarDocumento: vi.fn(),
  removerDocumento: vi.fn(),
  baixarArquivoOriginal: vi.fn(),
}))

vi.mock('@/features/ingestao/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/ingestao/api')>()
  return { ...original, ...apiMock }
})

function renderizar(
  competencia: string | null = '2026-12',
  aoVerTransacoes?: Parameters<typeof DocumentosPanel>[0]['aoVerTransacoes'],
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <DocumentosPanel competencia={competencia} aoVerTransacoes={aoVerTransacoes} />
    </QueryClientProvider>,
  )
}

describe('DocumentosPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.listarContasAtivas.mockResolvedValue([
      {
        id: 'conta-1',
        bancoId: 77,
        bancoNome: 'Banco Inter',
        titularId: 'tit-1',
        titularNome: 'Jean',
        nome: 'Cartão Inter',
        tipo: 'CartaoCredito',
        diaFechamento: 5,
        diaVencimento: 10,
        geraFaturaMensal: true,
        limiteCredito: 5000,
        cor: '#f97316',
        ativa: true,
        vigenciaInicio: '2026-01-01',
        vigenciaFim: null,
        criadoEm: '2026-01-01T00:00:00Z',
        atualizadoEm: '2026-01-01T00:00:00Z',
      },
      {
        id: 'conta-2',
        bancoId: 341,
        bancoNome: 'Itaú',
        titularId: 'tit-1',
        titularNome: 'Jean',
        nome: 'Cartão Itaú',
        tipo: 'CartaoCredito',
        diaFechamento: 10,
        diaVencimento: 18,
        geraFaturaMensal: true,
        limiteCredito: 8000,
        cor: '#2563eb',
        ativa: true,
        vigenciaInicio: '2026-01-01',
        vigenciaFim: null,
        criadoEm: '2026-01-01T00:00:00Z',
        atualizadoEm: '2026-01-01T00:00:00Z',
      },
    ])
    apiMock.listarDocumentos.mockResolvedValue({
      itens: [
        {
          id: 'doc-1',
          contaId: 'conta-1',
          contaNome: 'Cartão Inter',
          tipo: 'Fatura',
          competencia: '2026-12',
          status: 'AguardandoRevisao',
          valorTotal: 2348.64,
          somaItens: 2300.0,
          diferencaItens: -48.64,
          temDivergencia: true,
          dataVencimento: '2026-12-10',
          origemArquivo: 'Upload',
          confiancaGlobal: 0.96,
          qtdTransacoes: 26,
          arquivoId: 'arq-1',
          arquivoNomeOriginal: 'fatura-inter-dez.pdf',
          criadoEm: '2026-12-01T10:00:00Z',
          atualizadoEm: '2026-12-01T10:00:00Z',
        },
      ],
      pagina: 1,
      tamanhoPagina: 20,
      total: 1,
    })
    apiMock.editarDocumento.mockResolvedValue({
      id: 'doc-1',
      contaId: 'conta-2',
      contaNome: 'Cartão Itaú',
      tipo: 'Fatura',
      competencia: '2027-01',
      status: 'AguardandoRevisao',
      valorTotal: 2348.64,
      somaItens: 2300.0,
      diferencaItens: -48.64,
      temDivergencia: true,
      dataVencimento: '2026-12-10',
      origemArquivo: 'Upload',
      confiancaGlobal: 0.96,
      qtdTransacoes: 26,
      arquivoId: 'arq-1',
      arquivoNomeOriginal: 'fatura-inter-dez.pdf',
      criadoEm: '2026-12-01T10:00:00Z',
      atualizadoEm: '2026-12-02T10:00:00Z',
    })
    apiMock.removerDocumento.mockResolvedValue(undefined)
    apiMock.baixarArquivoOriginal.mockResolvedValue(undefined)
  })

  it('exibe arquivo vinculado, divergência e exige confirmação antes de excluir', async () => {
    const usuario = userEvent.setup()
    const aoVerTransacoes = vi.fn()
    renderizar('2026-12', aoVerTransacoes)

    expect(await screen.findByText('Cartão Inter')).toBeInTheDocument()
    expect(screen.getByText('fatura-inter-dez.pdf')).toBeInTheDocument()
    expect(screen.getByText('12/2026')).toBeInTheDocument()
    expect(screen.getByTestId('documento-divergencia-doc-1')).toHaveTextContent('Divergência:')

    await usuario.click(screen.getByRole('button', { name: 'Ver transações' }))
    expect(aoVerTransacoes).toHaveBeenCalledWith(expect.objectContaining({ id: 'doc-1' }))

    await usuario.click(screen.getByRole('button', { name: 'Original' }))
    await waitFor(() =>
      expect(apiMock.baixarArquivoOriginal).toHaveBeenCalledWith('arq-1', 'fatura-inter-dez.pdf'),
    )

    await usuario.click(screen.getByRole('button', { name: 'Excluir' }))

    expect(await screen.findByText('Excluir documento importado?')).toBeInTheDocument()
    expect(apiMock.removerDocumento).not.toHaveBeenCalled()

    await usuario.click(screen.getByRole('button', { name: 'Confirmar exclusão' }))

    await waitFor(() => expect(apiMock.removerDocumento).toHaveBeenCalledWith('doc-1'))
  })

  it('permite corrigir conta e competência de um documento', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-12')

    await usuario.click(await screen.findByRole('button', { name: 'Corrigir' }))

    const dialogo = await screen.findByTestId('documento-editar-dialogo')
    await waitFor(() =>
      expect(
        within(dialogo).getByRole('option', { name: /Cartão Itaú/ }),
      ).toBeInTheDocument(),
    )

    await usuario.selectOptions(within(dialogo).getByLabelText('Cartão de crédito'), 'conta-2')
    const campoComp = within(dialogo).getByLabelText('Competência')
    await usuario.clear(campoComp)
    await usuario.type(campoComp, '2027-01')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar correção' }))

    await waitFor(() => {
      expect(apiMock.editarDocumento).toHaveBeenCalledWith('doc-1', {
        contaId: 'conta-2',
        competencia: '2027-01',
      })
    })
  })

  it('alerta quando conta é incompatível e filtra apenas contas compatíveis ao corrigir', async () => {
    const usuario = userEvent.setup()
    apiMock.listarContasAtivas.mockResolvedValue([
      {
        id: 'conta-cc',
        bancoId: 77,
        bancoNome: 'Banco Inter',
        titularId: 'tit-1',
        titularNome: 'Jean',
        nome: 'Inter CC',
        tipo: 'ContaCorrente',
        diaFechamento: null,
        diaVencimento: null,
        geraFaturaMensal: false,
        limiteCredito: 0,
        cor: '#f97316',
        ativa: true,
        vigenciaInicio: '2026-01-01',
        vigenciaFim: null,
        criadoEm: '2026-01-01T00:00:00Z',
        atualizadoEm: '2026-01-01T00:00:00Z',
      },
      {
        id: 'conta-2',
        bancoId: 77,
        bancoNome: 'Banco Inter',
        titularId: 'tit-1',
        titularNome: 'Jean',
        nome: 'Cartão Inter',
        tipo: 'CartaoCredito',
        diaFechamento: 5,
        diaVencimento: 10,
        geraFaturaMensal: true,
        limiteCredito: 5000,
        cor: '#f97316',
        ativa: true,
        vigenciaInicio: '2026-01-01',
        vigenciaFim: null,
        criadoEm: '2026-01-01T00:00:00Z',
        atualizadoEm: '2026-01-01T00:00:00Z',
      },
    ])
    apiMock.listarDocumentos.mockResolvedValue({
      itens: [
        {
          id: 'doc-1',
          contaId: 'conta-cc',
          contaNome: 'Inter CC',
          contaTipo: 'ContaCorrente',
          contaIncompativel: true,
          tipo: 'Fatura',
          competencia: '2026-12',
          status: 'AguardandoRevisao',
          valorTotal: 3952.18,
          somaItens: 3952.18,
          diferencaItens: 0,
          temDivergencia: false,
          dataVencimento: '2026-12-10',
          origemArquivo: 'Upload',
          confiancaGlobal: 0.96,
          qtdTransacoes: 58,
          arquivoId: 'arq-1',
          arquivoNomeOriginal: 'fatura-inter-2026-07.pdf',
          criadoEm: '2026-12-01T10:00:00Z',
          atualizadoEm: '2026-12-01T10:00:00Z',
        },
      ],
      pagina: 1,
      tamanhoPagina: 20,
      total: 1,
    })

    renderizar('2026-12')

    expect(await screen.findByTestId('documento-conta-incompativel-doc-1')).toHaveTextContent(
      'Fatura em conta bancária',
    )

    await usuario.click(screen.getByRole('button', { name: 'Corrigir' }))
    const dialogo = await screen.findByTestId('documento-editar-dialogo')

    expect(within(dialogo).getByRole('option', { name: /Cartão Inter/ })).toBeInTheDocument()
    expect(within(dialogo).queryByRole('option', { name: /Inter CC/ })).not.toBeInTheDocument()
  })

  it('exibe soma considerada e contagem de transações ignoradas quando houver itens ignorados', async () => {
    apiMock.listarDocumentos.mockResolvedValue({
      itens: [
        {
          id: 'doc-ign',
          contaId: 'conta-1',
          contaNome: 'Cartão Inter',
          tipo: 'Fatura',
          competencia: '2026-03',
          status: 'Conciliado',
          valorTotal: 2502.33,
          somaItens: 1178.77,
          somaItensIgnorados: -1323.56,
          somaItensConsiderados: 2502.33,
          qtdTransacoesIgnoradas: 1,
          diferencaItens: 0,
          temDivergencia: false,
          dataVencimento: '2026-03-10',
          origemArquivo: 'Upload',
          confiancaGlobal: 0.98,
          qtdTransacoes: 22,
          arquivoId: 'arq-2',
          arquivoNomeOriginal: 'fatura-inter-2026-02.pdf',
          criadoEm: '2026-03-01T10:00:00Z',
          atualizadoEm: '2026-03-01T10:00:00Z',
        },
      ],
      pagina: 1,
      tamanhoPagina: 20,
      total: 1,
    })

    renderizar('2026-03')

    const resumoIgnoradas = await screen.findByTestId('documento-ignoradas-doc-ign')
    expect(resumoIgnoradas).toHaveTextContent('1 ignorada')
    expect(resumoIgnoradas).toHaveTextContent('1.323,56')
    expect(screen.queryByTestId('documento-divergencia-doc-ign')).not.toBeInTheDocument()
  })
})
