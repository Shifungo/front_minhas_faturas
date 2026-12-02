import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RespostaCobertura } from '@/features/ingestao/api'
import { CoberturaPanel } from '@/features/ingestao/CoberturaPanel'

/**
 * A feature inteira conversa com a API por `@/features/ingestao/api`, então o
 * mock do módulo basta para exercitar a tela sem rede.
 *
 * `TAMANHO_PAGINA_ARQUIVOS` precisa existir no factory porque `queries.ts`
 * importa a constante como valor, não como tipo.
 */
const apiMock = vi.hoisted(() => ({
  obterCobertura: vi.fn(),
  listarArquivos: vi.fn(),
  solicitarUrlUpload: vi.fn(),
  enviarArquivo: vi.fn(),
  confirmarUpload: vi.fn(),
  reprocessarArquivo: vi.fn(),
  dispensarDocumento: vi.fn(),
}))

vi.mock('@/features/ingestao/api', () => ({
  TAMANHO_PAGINA_ARQUIVOS: 20,
  ...apiMock,
}))

function montarCobertura(sobrescrever: Partial<RespostaCobertura> = {}): RespostaCobertura {
  return {
    competencia: '2026-03',
    cobertura: 0.5,
    esperados: [
      { contaId: 'conta-corrente', nome: 'Conta Corrente', documentoId: 'documento-1' },
      { contaId: 'cartao-platinum', nome: 'Cartão Platinum', documentoId: null },
    ],
    recebidos: [{ contaId: 'conta-corrente', nome: 'Conta Corrente', documentoId: 'documento-1' }],
    faltantes: [{ contaId: 'cartao-platinum', nome: 'Cartão Platinum', documentoId: null }],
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
      <CoberturaPanel competencia={competencia} />
    </QueryClientProvider>,
  )
}

describe('CoberturaPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('exibe o percentual devolvido pela API sem recalcular', async () => {
    apiMock.obterCobertura.mockResolvedValue(montarCobertura())

    renderizar('2026-03')

    expect(await screen.findByTestId('cobertura-percentual')).toHaveTextContent('50%')
    expect(apiMock.obterCobertura).toHaveBeenCalledWith('2026-03')
  })

  it('registra a dispensa do documento faltante com o motivo informado', async () => {
    apiMock.obterCobertura.mockResolvedValue(montarCobertura())
    apiMock.dispensarDocumento.mockResolvedValue(undefined)

    const usuario = userEvent.setup()
    renderizar('2026-03')

    await usuario.click(await screen.findByRole('button', { name: 'Dispensar' }))
    await usuario.type(await screen.findByLabelText('Motivo (opcional)'), 'Conta sem movimentação')
    await usuario.click(screen.getByRole('button', { name: 'Confirmar dispensa' }))

    await waitFor(() => {
      expect(apiMock.dispensarDocumento).toHaveBeenCalledWith({
        contaId: 'cartao-platinum',
        competencia: '2026-03',
        motivo: 'Conta sem movimentação',
      })
    })
  })

  it('mostra o estado vazio quando a API não espera documentos', async () => {
    apiMock.obterCobertura.mockResolvedValue(
      montarCobertura({ esperados: [], recebidos: [], faltantes: [] }),
    )

    renderizar(null)

    expect(await screen.findByTestId('empty-state')).toHaveTextContent('Nenhuma conta monitorada')
    expect(apiMock.obterCobertura).toHaveBeenCalledWith(null)
  })
})
