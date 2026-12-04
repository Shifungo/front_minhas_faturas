import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

/**
 * Rótulo textual de status.
 *
 * A cor nunca é o único sinal (`docs/08-frontend.md` §9): todo status carrega o
 * nome escrito, então a tela continua legível sem distinguir tons.
 */

type TomStatus = 'positivo' | 'pendente' | 'negativo' | 'neutro'

const VOCABULARIO: Record<string, { rotulo: string; tom: TomStatus }> = {
  // Arquivos
  AguardandoUpload: { rotulo: 'Aguardando envio', tom: 'neutro' },
  Pendente: { rotulo: 'Pendente', tom: 'pendente' },
  Processando: { rotulo: 'Processando', tom: 'pendente' },
  Processado: { rotulo: 'Processado', tom: 'positivo' },
  Falha: { rotulo: 'Falha', tom: 'negativo' },

  // Documentos e resumo mensal
  Recebido: { rotulo: 'Recebido', tom: 'neutro' },
  AguardandoRevisao: { rotulo: 'Aguardando revisão', tom: 'pendente' },
  Rejeitado: { rotulo: 'Rejeitado', tom: 'negativo' },
  Completo: { rotulo: 'Completo', tom: 'positivo' },
  Atencao: { rotulo: 'Atenção', tom: 'negativo' },
  SemDocumentos: { rotulo: 'Sem documentos', tom: 'neutro' },

  // Lançamentos temporários / revisão
  AutoAprovado: { rotulo: 'Auto-aprovado', tom: 'positivo' },
  Aprovado: { rotulo: 'Aprovado', tom: 'positivo' },
  Corrigido: { rotulo: 'Corrigido', tom: 'neutro' },
  Sugerido: { rotulo: 'Sugerido', tom: 'pendente' },
  Conciliado: { rotulo: 'Conciliado', tom: 'positivo' },
  Descartado: { rotulo: 'Descartado', tom: 'neutro' },
  NaoLocalizado: { rotulo: 'Não localizado', tom: 'negativo' },

  // Compras e parcelas
  Ativa: { rotulo: 'Ativa', tom: 'positivo' },
  Quitada: { rotulo: 'Quitada', tom: 'neutro' },
  Cancelada: { rotulo: 'Cancelada', tom: 'neutro' },
  Estornada: { rotulo: 'Estornada', tom: 'negativo' },
  Prevista: { rotulo: 'Prevista', tom: 'pendente' },
  Faturada: { rotulo: 'Faturada', tom: 'positivo' },
  Conciliada: { rotulo: 'Conciliada', tom: 'positivo' },

  // Alertas
  Aberto: { rotulo: 'Aberto', tom: 'pendente' },
  Lido: { rotulo: 'Lido', tom: 'neutro' },
  Resolvido: { rotulo: 'Resolvido', tom: 'positivo' },
  Ignorado: { rotulo: 'Ignorado', tom: 'neutro' },

  // Severidade de alerta
  Baixa: { rotulo: 'Baixa', tom: 'neutro' },
  Media: { rotulo: 'Média', tom: 'pendente' },
  Alta: { rotulo: 'Alta', tom: 'negativo' },

  // Veredito de simulação de compra
  Viavel: { rotulo: 'Viável', tom: 'positivo' },
  Apertado: { rotulo: 'Apertado', tom: 'pendente' },
  Inviavel: { rotulo: 'Inviável', tom: 'negativo' },

  // Pacing de gasto variável
  Abaixo: { rotulo: 'Abaixo do esperado', tom: 'positivo' },
  NoRitmo: { rotulo: 'No ritmo esperado', tom: 'neutro' },
  Acelerado: { rotulo: 'Acelerado', tom: 'negativo' },
}

const CLASSE_TOM: Record<TomStatus, string> = {
  positivo: 'bg-emerald-600 text-white',
  pendente: 'bg-amber-500 text-black',
  negativo: 'bg-destructive text-white',
  neutro: 'bg-muted text-muted-foreground',
}

interface StatusBadgeProps {
  readonly status: string
  readonly className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const conhecido = VOCABULARIO[status]

  if (!conhecido) {
    return (
      <Badge variant="outline" className={className}>
        {status}
      </Badge>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        CLASSE_TOM[conhecido.tom],
        className,
      )}
      data-testid="status-badge"
    >
      {conhecido.rotulo}
    </span>
  )
}
