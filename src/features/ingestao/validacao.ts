/**
 * Validação local dos arquivos antes do upload.
 *
 * Repete no cliente os limites de produto (10 MB, formatos suportados) para
 * evitar viagens inúteis ao storage. O backend continua sendo a autoridade:
 * `Storage:TamanhoMaximoBytes` decide o limite real
 * (`IngestionUseCases.cs`).
 */

export const LIMITE_UPLOAD_BYTES = 10 * 1024 * 1024

export const EXTENSOES_ACEITAS = ['.pdf', '.csv', '.txt', '.jpg', '.jpeg', '.png'] as const

const TIPOS_ACEITOS = new Set([
  'application/pdf',
  'text/csv',
  'text/plain',
  'image/jpeg',
  'image/png',
])

/** Valor do atributo `accept` do input de arquivo. */
export const ACCEPT_ARQUIVOS = EXTENSOES_ACEITAS.join(',')

/** Devolve a mensagem do primeiro problema encontrado, ou `null` se o arquivo é aceitável. */
export function validarArquivo(arquivo: File): string | null {
  if (arquivo.size <= 0) {
    return 'O arquivo está vazio.'
  }

  if (arquivo.size > LIMITE_UPLOAD_BYTES) {
    return 'O arquivo tem mais de 10 MB. Reduza ou divida o documento antes de enviar.'
  }

  const nome = arquivo.name.toLowerCase()
  const extensaoAceita = EXTENSOES_ACEITAS.some((extensao) => nome.endsWith(extensao))
  if (!extensaoAceita) {
    return 'Formato não aceito. Envie PDF, CSV, TXT, JPG ou PNG.'
  }

  const tipo = arquivo.type.trim().toLowerCase()
  if (tipo !== '' && !TIPOS_ACEITOS.has(tipo)) {
    return `Tipo de conteúdo não aceito: ${tipo}.`
  }

  return null
}
