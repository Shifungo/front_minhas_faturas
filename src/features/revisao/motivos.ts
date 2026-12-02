/**
 * Rótulos legíveis para os códigos de `MotivoRevisao` devolvidos pela API.
 *
 * O backend envia o código do enum em `motivos` (array) e também em `motivo`
 * (texto separado por vírgulas, por compatibilidade). A tradução é só
 * apresentação: nada aqui decide aprovação ou correção.
 */

const ROTULOS: Record<string, string> = {
  CategoriaIndefinida: 'Categoria indefinida',
  ConfiancaAbaixoDoMinimo: 'Confiança abaixo do mínimo',
  ValorAcimaDoLimiteSemRegra: 'Valor acima do limite sem regra',
  ParcelamentoInconsistente: 'Parcelamento inconsistente',
  DivergenciaSomaItens: 'Divergência na soma dos itens',
  PossivelDuplicata: 'Possível duplicata',
}

/** Converte um código em texto; códigos desconhecidos são exibidos como vieram. */
export function rotuloMotivo(codigo: string): string {
  return ROTULOS[codigo] ?? codigo
}

/**
 * Lista os motivos de um item já traduzidos.
 *
 * Prefere o array `motivos`; quando ele vem vazio, separa o texto legado de
 * `motivo`, ignorando trechos em branco.
 */
export function descreverMotivos(item: {
  readonly motivo: string | null
  readonly motivos: readonly string[]
}): string[] {
  const codigos =
    item.motivos.length > 0
      ? item.motivos
      : (item.motivo ?? '')
          .split(',')
          .map((codigo) => codigo.trim())
          .filter((codigo) => codigo.length > 0)

  return codigos.map(rotuloMotivo)
}
