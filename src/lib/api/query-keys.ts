/**
 * Chaves de cache do TanStack Query.
 *
 * Toda chave usada por uma feature é declarada aqui; dados mensais sempre incluem
 * a competência (`AAAA-MM`) para que a invalidação seja cirúrgica
 * (`docs/08-frontend.md` §6, regra 3).
 */

export interface PaginacaoParams {
  readonly pagina: number
  readonly tamanhoPagina: number
}

export interface LancamentoFiltro {
  readonly status?: string
  readonly competencia?: string
}

export interface TransacaoFiltro {
  readonly competencia?: string
  readonly contaId?: string
  readonly categoriaId?: string
  readonly documentoId?: string
  readonly revisao?: string
  readonly busca?: string
  readonly apenasSemRecorrencia?: boolean
  readonly ignorada?: boolean
  readonly pagina?: number
  readonly tamanhoPagina?: number
}

export interface AlertaFiltro {
  readonly competencia?: string
  readonly situacao?: string
}

export const queryKeys = {
  eu: () => ['eu'] as const,

  catalogo: () => ['catalogo'] as const,

  bancos: () => ['bancos'] as const,

  titulares: (incluirInativos = false) => ['titulares', incluirInativos] as const,

  titularesTodos: () => ['titulares'] as const,

  configuracaoFinanceira: (titularId: string | null = null) =>
    ['configuracao-financeira', titularId ?? 'global'] as const,

  configuracaoFinanceiraTodas: () => ['configuracao-financeira'] as const,

  contas: (incluirInativas = false) => ['contas', incluirInativas] as const,

  contasTodas: () => ['contas'] as const,

  categoriasCadastro: (incluirInativas = false) => ['categorias', incluirInativas] as const,

  categoriasTodas: () => ['categorias'] as const,

  categoriaRegras: (incluirInativas = false) => ['categorias', 'regras', incluirInativas] as const,

  categoriaRegrasTodas: () => ['categorias', 'regras'] as const,

  recorrencias: (direcao?: string, incluirInativas = false) =>
    ['recorrencias', direcao ?? 'todas', incluirInativas] as const,

  recorrenciasTodas: () => ['recorrencias'] as const,

  recorrenciaDetalhe: (id: string) => ['recorrencias', 'detalhe', id] as const,

  recorrenciaOcorrencias: (id: string, meses = 12, ate?: string) =>
    ['recorrencias', 'ocorrencias', id, meses, ate ?? 'atual'] as const,

  recorrenciasResumoMes: (competencia: string, titularId: string | null = null) =>
    ['recorrencias', 'resumo', competencia, titularId ?? 'todos'] as const,

  previstos: () => ['previstos'] as const,

  orcamentos: (competencia?: string) => ['orcamentos', competencia ?? 'todas'] as const,

  orcamentosTodos: () => ['orcamentos'] as const,

  metas: (incluirInativas = false) => ['metas', incluirInativas] as const,

  metasTodas: () => ['metas'] as const,

  documentos: (pagina: number, tamanhoPagina: number, competencia?: string, contaId?: string) =>
    ['documentos', pagina, tamanhoPagina, competencia ?? 'todas', contaId ?? 'todas'] as const,

  documento: (id: string) => ['documentos', 'detalhe', id] as const,

  resumoCompetencias: (limite = 12) => ['documentos', 'competencias', limite] as const,

  documentosTodos: () => ['documentos'] as const,

  arquivos: (paginacao: PaginacaoParams, competencia?: string | null) =>
    ['arquivos', paginacao.pagina, paginacao.tamanhoPagina, competencia ?? 'todas'] as const,

  /** Prefixo de todas as páginas de arquivos, usado para invalidar a lista inteira. */
  arquivosTodos: () => ['arquivos'] as const,

  cobertura: (competencia: string) => ['cobertura', competencia] as const,

  coberturaTodas: () => ['cobertura'] as const,

  revisao: (competencia: string) => ['revisao', competencia] as const,

  revisaoTodas: () => ['revisao'] as const,

  lancamentos: (filtro: LancamentoFiltro = {}) =>
    ['lancamentos', filtro.status ?? 'todos', filtro.competencia ?? 'todas'] as const,

  /** Prefixo de todas as listas e detalhes de lançamentos. */
  lancamentosTodos: () => ['lancamentos'] as const,

  lancamento: (id: string) => ['lancamentos', 'detalhe', id] as const,

  transacoes: (filtro: TransacaoFiltro = {}) =>
    [
      'transacoes',
      filtro.competencia ?? 'todas',
      filtro.contaId ?? 'todas',
      filtro.categoriaId ?? 'todas',
      filtro.documentoId ?? 'todos',
      filtro.revisao ?? 'todas',
      filtro.busca ?? '',
      filtro.apenasSemRecorrencia ?? false,
      filtro.ignorada ?? 'todas',
      filtro.pagina ?? 1,
      filtro.tamanhoPagina ?? 20,
    ] as const,

  transacoesTodos: () => ['transacoes'] as const,

  conciliacaoSugestoes: (competencia: string) => ['conciliacao', 'sugestoes', competencia] as const,

  /** Prefixo de todas as consultas de conciliação, usado após confirmar ou reverter. */
  conciliacaoTodos: () => ['conciliacao'] as const,

  fluxoCaixaProjecao: (competencia: string, meses: number, titularId: string | null = null) =>
    ['fluxo-caixa', 'projecao', competencia, meses, titularId ?? 'todos'] as const,

  fluxoCaixaLimites: (competencia: string, titularId: string | null = null) =>
    ['fluxo-caixa', 'limites', competencia, titularId ?? 'todos'] as const,

  /** Prefixo de projeção e limites, usado por escritas que mudam o fluxo futuro. */
  fluxoCaixaTodos: () => ['fluxo-caixa'] as const,

  relatorio: (competencia: string, titularId: string | null = null) =>
    ['relatorios', competencia, titularId ?? 'todos'] as const,

  /** Prefixo de todos os relatórios mensais, usado por ações que cruzam competências. */
  relatoriosTodos: () => ['relatorios'] as const,

  compra: (id: string) => ['compras', id] as const,

  /** Prefixo de todas as compras consultadas, usado depois de criar uma compra. */
  comprasTodos: () => ['compras'] as const,

  simulacao: (id: string) => ['consultor', 'simulacoes', id] as const,

  resumoDiario: (competencia: string) => ['consultor', 'resumo-diario', competencia] as const,

  /** Prefixo do resumo diário, usado quando alertas mudam de situação. */
  resumoDiarioTodos: () => ['consultor', 'resumo-diario'] as const,

  alertas: (filtro: AlertaFiltro = {}) =>
    ['alertas', filtro.competencia ?? 'todas', filtro.situacao ?? 'todas'] as const,

  /** Prefixo de todas as listas de alertas, usado ao resolver ou gerar alertas. */
  alertasTodos: () => ['alertas'] as const,
} as const
