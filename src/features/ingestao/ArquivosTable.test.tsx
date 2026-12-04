import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArquivoResumido } from '@/features/ingestao/api'
import { ArquivosTable } from '@/features/ingestao/ArquivosTable'

const apiMock = vi.hoisted(() => ({
  listarArquivos: vi.fn(),
  reprocessarArquivo: vi.fn(),
}))

vi.mock('@/features/ingestao/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/ingestao/api')>()
  return {
    ...original,
    listarArquivos: apiMock.listarArquivos,
    reprocessarArquivo: apiMock.reprocessarArquivo,
  }
})

function montarArquivo(sobrescrever: Partial<ArquivoResumido> = {}): ArquivoResumido {
  return {
    id: 'arquivo-1',
    nomeOriginal: 'fatura-inter-2026-10.pdf',
    mimeType: 'application/pdf',
    tamanhoBytes: 42000,
    status: 'Processado',
    documentoId: 'doc-1',
    contaId: 'conta-cartao',
    competencia: '2026-10',
    tentativas: 1,
    erroMensagem: null,
    criadoEm: '2026-10-08T10:00:00+00:00',
    atualizadoEm: '2026-10-08T10:01:00+00:00',
    ...sobrescrever,
  }
}

function renderizar() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <ArquivosTable competencia="2026-10" />
    </QueryClientProvider>,
  )
}

describe('ArquivosTable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.listarArquivos.mockResolvedValue({
      pagina: 1,
      tamanhoPagina: 20,
      total: 2,
      itens: [
        montarArquivo({
          id: 'arq-processado',
          nomeOriginal: 'fatura-processada.pdf',
          status: 'Processado',
        }),
        montarArquivo({
          id: 'arq-falha',
          nomeOriginal: 'fatura-falha.pdf',
          status: 'Falha',
          erroMensagem: 'Timeout na IA',
        }),
      ],
    })
    apiMock.reprocessarArquivo.mockResolvedValue({
      arquivoId: 'arq-processado',
      status: 'Pendente',
    })
  })

  it('pede confirmação e envia substituirDocumento=true ao reprocessar arquivo Processado', async () => {
    const usuario = userEvent.setup()
    renderizar()

    const linha = (await screen.findByText('fatura-processada.pdf')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: 'Reprocessar' }))

    const dialogo = await screen.findByTestId('reprocessar-confirmacao')
    expect(within(dialogo).getByText(/substituídas atomicamente/i)).toBeTruthy()
    expect(apiMock.reprocessarArquivo).not.toHaveBeenCalled()

    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar reprocessamento' }))

    await waitFor(() => {
      expect(apiMock.reprocessarArquivo).toHaveBeenCalledWith('arq-processado', true)
    })
  })

  it('reenvia arquivo em Falha direto com substituirDocumento=false', async () => {
    const usuario = userEvent.setup()
    renderizar()

    const linha = (await screen.findByText('fatura-falha.pdf')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: 'Reprocessar' }))

    await waitFor(() => {
      expect(apiMock.reprocessarArquivo).toHaveBeenCalledWith('arq-falha', false)
    })
  })

  it('filtra arquivos pela competência quando filtrarPorCompetencia é true', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <ArquivosTable competencia="2026-10" filtrarPorCompetencia />
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Importações do mês')).toBeInTheDocument()
    expect(apiMock.listarArquivos).toHaveBeenCalledWith(1, 20, '2026-10')
  })
})
