import { describe, expect, it } from 'vitest'
import {
  ACCEPT_ARQUIVOS,
  LIMITE_UPLOAD_BYTES,
  validarArquivo,
} from '@/features/ingestao/validacao'

function arquivo(nome: string, tipo: string, tamanho: number): File {
  return new File([new Uint8Array(tamanho)], nome, { type: tipo })
}

describe('validarArquivo', () => {
  it('aceita PDF dentro do limite', () => {
    expect(validarArquivo(arquivo('fatura.pdf', 'application/pdf', 1024))).toBeNull()
  })

  it('recusa arquivo vazio', () => {
    expect(validarArquivo(arquivo('fatura.pdf', 'application/pdf', 0))).toBe(
      'O arquivo está vazio.',
    )
  })

  it('recusa arquivo acima de 10 MB sem passar pela API', () => {
    const acimaDoLimite = arquivo('extrato.pdf', 'application/pdf', LIMITE_UPLOAD_BYTES + 1)

    expect(validarArquivo(acimaDoLimite)).toContain('10 MB')
  })

  it('recusa extensão fora da lista', () => {
    expect(validarArquivo(arquivo('planilha.xlsx', '', 10))).toBe(
      'Formato não aceito. Envie PDF, CSV, TXT, JPG ou PNG.',
    )
  })

  it('recusa tipo de conteúdo divergente', () => {
    expect(validarArquivo(arquivo('fatura.pdf', 'application/zip', 10))).toBe(
      'Tipo de conteúdo não aceito: application/zip.',
    )
  })

  it('expoe a lista de extensões para o input', () => {
    expect(ACCEPT_ARQUIVOS).toBe('.pdf,.csv,.txt,.jpg,.jpeg,.png')
  })
})
