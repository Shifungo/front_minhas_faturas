import { cn } from '@/lib/utils'
import { formatCurrency } from '@/lib/money'

const toneClass = {
  neutral: 'text-foreground',
  positive: 'text-emerald-600',
  negative: 'text-red-600',
} as const

export type MoneyTone = keyof typeof toneClass

interface MoneyTextProps {
  value: number
  tone?: MoneyTone
  className?: string
}

export function MoneyText({ value, tone = 'neutral', className }: MoneyTextProps) {
  return (
    <span className={cn('tabular-nums', toneClass[tone], className)} data-testid="money-text">
      {formatCurrency(value)}
    </span>
  )
}
