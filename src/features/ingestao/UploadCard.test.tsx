import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ContaUpload } from '@/features/ingestao/api'
import { UploadCard } from '@/features/ingestao/UploadCard'

const apiMock = vi.hoisted(() => ({
  listarContasAtivas: vi.fn(),
  solicitarUrlUpload: vi.fn(),
  enviarArquivo: vi.fn(),
  confirmarUpload: vi.fn(),
}))

vi.mock('@/features/ingestao/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/ingestao/api')>()
  return {
    ...original,
    listarContasAtivas: apiMock.listarContasAtivas,
    solicitarUrlUpload: apiMock.solicitarUrlUpload,
    enviarArquivo: apiMock.enviarArquivo,
    confirmarUpload: apiMock.confirmarUpload,
  }
})

function montarConta(sobrescrever: Partial<ContaUpload> = {}): ContaUpload {
  return {
    id: 'conta-corrente-1',
    bancoId: 341,
    bancoNome: 'Itaú Unibanco',
    titularId: 'titular-1',
    titularNome: 'Titular Principal',
    nome: 'Conta Corrente',
    tipo: 'ContaCorrente',
    diaFechamento: null,
    diaVencimento: null,
    geraFaturaMensal: false,
    limiteCredito: 0,
    cor: '#2563eb',
    ativa: true,
    vigenciaInicio: '2026-01-01',
    vigenciaFim: null,
    criadoEm: '2026-01-01T00:00:00Z',
    atualizadoEm: '2026-01-01T00:00:00Z',
    ...sobrescrever,
  }
}

function renderizar(competencia: string | null = '2026-11') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <UploadCard competencia={competencia} />
    </QueryClientProvider>,
  )
}

describe('UploadCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.listarContasAtivas.mockResolvedValue([
      montarConta({ id: 'conta-corrente', nome: 'Conta Corrente', tipo: 'ContaCorrente' }),
      montarConta({
        id: 'conta-cartao',
        nome: 'Cartão Itaú',
        tipo: 'CartaoCredito',
        geraFaturaMensal: true,
      }),
    ])
    apiMock.solicitarUrlUpload.mockResolvedValue({
      arquivoId: 'arq-1',
      storageKey: 'usuarios/1/arq-1/fatura.pdf',
      uploadUrl: 'http://127.0.0.1:10010/devstoreaccount1/doc/fatura.pdf?sig=ok',
      metodo: 'PUT',
      cabecalhos: { 'x-ms-blob-type': 'BlockBlob' },
      expiraEm: '2026-11-15T12:15:00Z',
    })
    apiMock.enviarArquivo.mockResolvedValue(undefined)
    apiMock.confirmarUpload.mockResolvedValue({ arquivoId: 'arq-1', status: 'Pendente' })
  })

  it('envia o contaId do cartão escolhido ao subir fatura com várias contas ativas', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-11')

    const seletorConta = await screen.findByLabelText('Conta')
    await waitFor(() => {
      expect(screen.getByRole('option', { name: /Cartão Itaú/ })).toBeInTheDocument()
    })

    await usuario.selectOptions(seletorConta, 'conta-cartao')

    const arquivo = new File([new Uint8Array(64)], 'fatura-cartao.pdf', {
      type: 'application/pdf',
    })
    await usuario.upload(screen.getByLabelText('Arquivo'), arquivo)
    await usuario.click(screen.getByRole('button', { name: 'Enviar arquivo' }))

    await waitFor(() => {
      expect(apiMock.solicitarUrlUpload).toHaveBeenCalledWith({
        nomeOriginal: 'fatura-cartao.pdf',
        mimeType: 'application/pdf',
        tamanhoBytes: 64,
        origem: 'Upload',
        contaId: 'conta-cartao',
        competencia: '2026-11',
      })
    })

    expect(apiMock.confirmarUpload).toHaveBeenCalledWith({
      arquivoId: 'arq-1',
      nomeOriginal: 'fatura-cartao.pdf',
      mimeType: 'application/pdf',
      tamanhoBytes: 64,
      contaId: 'conta-cartao',
      competencia: '2026-11',
    })
  })

  it('exige escolher a conta quando existem várias contas ativas', async () => {
    const usuario = userEvent.setup()
    renderizar('2026-11')

    await waitFor(() => {
      expect(screen.getByRole('option', { name: /Cartão Itaú/ })).toBeInTheDocument()
    })

    const arquivo = new File([new Uint8Array(64)], 'fatura.pdf', { type: 'application/pdf' })
    await usuario.upload(screen.getByLabelText('Arquivo'), arquivo)
    await usuario.click(screen.getByRole('button', { name: 'Enviar arquivo' }))

    expect(await screen.findByText('Escolha a conta antes de enviar o arquivo.')).toBeInTheDocument()
    expect(apiMock.solicitarUrlUpload).not.toHaveBeenCalled()
  })
})
