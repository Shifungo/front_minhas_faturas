/**
 * Formatação de valores que a API já calculou.
 *
 * Nada aqui faz aritmética de negócio: percentuais, tamanhos e datas chegam
 * prontos do backend e são apenas apresentados (`docs/08-frontend.md` §5.2).
 */

const percentualFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'percent',
  maximumFractionDigits: 0,
})

const dataHoraFormatter = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
})

const dataFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })

const UNIDADES_TAMANHO = ['B', 'KB', 'MB', 'GB'] as const

/** Exibe uma fração já calculada pela API (`0.5` → `50%`). */
export function formatarPercentual(fracao: number | string): string {
  const valor = Number(fracao)
  return Number.isFinite(valor) ? percentualFormatter.format(valor) : String(fracao)
}

/** Exibe um instante ISO em data e hora locais; devolve o original se inválido. */
export function formatarDataHora(iso: string): string {
  const data = new Date(iso)
  return Number.isNaN(data.getTime()) ? iso : dataHoraFormatter.format(data)
}

/**
 * Exibe uma data `AAAA-MM-DD` sem deslocamento de fuso.
 *
 * `new Date('2026-03-05')` é meia-noite UTC; em São Paulo isso volta um dia.
 * Datas puras são montadas com os componentes locais, e o resto passa pelo
 * parser normal (instantes ISO completos).
 */
export function formatarData(iso: string): string {
  const somenteData = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)

  if (somenteData !== null) {
    const [, ano, mes, dia] = somenteData
    return dataFormatter.format(new Date(Number(ano), Number(mes) - 1, Number(dia)))
  }

  const data = new Date(iso)
  return Number.isNaN(data.getTime()) ? iso : dataFormatter.format(data)
}

/** Exibe um tamanho em bytes com unidade binária, apenas para leitura humana. */
export function formatarTamanho(bytes: number | string): string {
  const valor = Number(bytes)
  if (!Number.isFinite(valor) || valor <= 0) {
    return '0 B'
  }

  let restante = valor
  let indice = 0
  while (restante >= 1024 && indice < UNIDADES_TAMANHO.length - 1) {
    restante /= 1024
    indice += 1
  }

  const numero = new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: indice === 0 ? 0 : 1,
  }).format(restante)

  return `${numero} ${UNIDADES_TAMANHO[indice]}`
}
