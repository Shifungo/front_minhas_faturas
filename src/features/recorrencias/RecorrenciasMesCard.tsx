import { useState, type FormEvent } from 'react'
import { AlertCircleIcon, LinkIcon, MessageSquareTextIcon } from 'lucide-react'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { MoneyText } from '@/components/MoneyText'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import type {
  ResumoRecorrenciaMesItem,
  StatusOcorrenciaRecorrencia,
  TipoAlteracaoValor,
  TipoJustificativaRecorrencia,
} from '@/features/recorrencias/api'
import {
  useJustificarRecorrenciaMes,
  useResumoRecorrenciasMes,
  useTransacoesCandidatasMes,
  useVincularTransacaoMes,
} from '@/features/recorrencias/queries'
import { formatCompetencia } from '@/lib/competencia'
import { formatarData } from '@/lib/formatos'
import { isApiError, problemDetailText } from '@/lib/problem-details'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

const ROTULO_STATUS: Record<StatusOcorrenciaRecorrencia, string> = {
  Paga: 'Paga / Recebida',
  AguardandoDocumento: 'Aguardando doc',
  Ausente: 'Ausente',
  ValorAlterado: 'Valor alterado',
  Justificada: 'Justificada',
}

function varianteStatus(
  status: StatusOcorrenciaRecorrencia,
): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'Paga':
      return 'default'
    case 'Ausente':
    case 'ValorAlterado':
      return 'destructive'
    case 'Justificada':
      return 'secondary'
    default:
      return 'outline'
  }
}

interface RecorrenciasMesCardProps {
  readonly competencia: string | null
  readonly titularId?: string | null
}

function criarColunasRecorrenciasMes(
  aoSolicitarVinculo: (item: ResumoRecorrenciaMesItem) => void,
  aoAbrirJustificativa: (item: ResumoRecorrenciaMesItem) => void,
): readonly ColunaDataTable<ResumoRecorrenciaMesItem>[] {
  return [
    {
      id: 'recorrencia',
      cabecalho: 'Recorrência',
      ordenarPor: (item) => item.descricao,
      celula: (item) => (
        <>
          <div className="font-medium">{item.descricao}</div>
          <div className="text-xs text-muted-foreground">
            {item.direcao} · {item.contaNome} · dia {String(item.dia)}
          </div>
        </>
      ),
    },
    {
      id: 'natureza',
      cabecalho: 'Natureza',
      ordenarPor: (item) => (item.natureza === 'Fixa' ? 'Fixa' : 'Variável'),
      celula: (item) => (
        <Badge variant="outline">{item.natureza === 'Fixa' ? 'Fixa' : 'Variável'}</Badge>
      ),
    },
    {
      id: 'status',
      cabecalho: 'Status',
      ordenarPor: (item) => ROTULO_STATUS[item.status],
      celula: (item) => (
        <Badge variant={varianteStatus(item.status)}>{ROTULO_STATUS[item.status]}</Badge>
      ),
    },
    {
      id: 'esperado',
      cabecalho: 'Esperado',
      alinhamento: 'right',
      ordenarPor: (item) => Number(item.valorEsperado),
      celula: (item) => <MoneyText value={Number(item.valorEsperado)} />,
    },
    {
      id: 'real',
      cabecalho: 'Real',
      alinhamento: 'right',
      ordenarPor: (item) => (item.valorReal === null ? null : Number(item.valorReal)),
      celula: (item) =>
        item.valorReal === null ? '—' : <MoneyText value={Number(item.valorReal)} />,
    },
    {
      id: 'anoAnterior',
      cabecalho: 'Ano anterior',
      alinhamento: 'right',
      classeCelula: 'text-xs',
      ordenarPor: (item) => (item.valorAnoAnterior === null ? null : Number(item.valorAnoAnterior)),
      celula: (item) =>
        item.valorAnoAnterior === null ? (
          '—'
        ) : (
          <span>
            <MoneyText value={Number(item.valorAnoAnterior)} />
            {item.variacaoAnoAnteriorPercentual !== null ? (
              <span className="ml-1 text-muted-foreground">
                ({Number(item.variacaoAnoAnteriorPercentual) > 0 ? '+' : ''}
                {String(item.variacaoAnoAnteriorPercentual)}%)
              </span>
            ) : null}
          </span>
        ),
    },
    {
      id: 'justificativa',
      cabecalho: 'Justificativa',
      classeCelula: 'max-w-44 whitespace-normal text-xs',
      ordenarPor: (item) => (item.justificativaValor ?? item.justificativaAusencia)?.descricao ?? null,
      celula: (item) => (item.justificativaValor ?? item.justificativaAusencia)?.descricao ?? '—',
    },
    {
      id: 'acoes',
      cabecalho: 'Ações',
      alinhamento: 'right',
      celula: (item) => (
        <div className="flex justify-end gap-1">
          {item.transacaoId === null ? (
            <Button type="button" variant="ghost" size="xs" onClick={() => aoSolicitarVinculo(item)}>
              <LinkIcon aria-hidden="true" />
              Vincular
            </Button>
          ) : null}
          <Button
            type="button"
            variant={item.precisaJustificativa ? 'default' : 'outline'}
            size="xs"
            onClick={() => aoAbrirJustificativa(item)}
          >
            <MessageSquareTextIcon aria-hidden="true" />
            Justificar
          </Button>
        </div>
      ),
    },
  ]
}

export function RecorrenciasMesCard({ competencia, titularId = null }: RecorrenciasMesCardProps) {
  const resumo = useResumoRecorrenciasMes(competencia, titularId)
  const justificar = useJustificarRecorrenciaMes()
  const vincular = useVincularTransacaoMes()

  const [itemJustificar, setItemJustificar] = useState<ResumoRecorrenciaMesItem | null>(null)
  const [justDescricao, setJustDescricao] = useState('')
  const [justAlteracao, setJustAlteracao] = useState<TipoAlteracaoValor>('Pontual')

  const [itemVincular, setItemVincular] = useState<ResumoRecorrenciaMesItem | null>(null)

  const competenciaEfetiva = resumo.data?.competencia ?? competencia
  const candidatas = useTransacoesCandidatasMes(
    itemVincular !== null ? competenciaEfetiva : null,
    itemVincular?.contaId ?? null,
  )

  if (resumo.isPending) {
    return <Skeleton className="h-40 w-full" />
  }

  if (resumo.isError) {
    return <ErrorState erro={resumo.error} aoTentarNovamente={() => void resumo.refetch()} />
  }

  const dados = resumo.data
  const erroMutacao = justificar.error ?? vincular.error

  function abrirJustificativa(item: ResumoRecorrenciaMesItem) {
    setItemJustificar(item)
    setItemVincular(null)
    setJustAlteracao('Pontual')
    const atual =
      item.status === 'ValorAlterado'
        ? item.justificativaValor?.descricao
        : item.justificativaAusencia?.descricao
    setJustDescricao(atual ?? '')
  }

  function salvarJustificativa(e: FormEvent) {
    e.preventDefault()
    if (itemJustificar === null || justDescricao.trim() === '') return
    const tipo: TipoJustificativaRecorrencia =
      itemJustificar.status === 'ValorAlterado' ? 'AlteracaoValor' : 'Ausencia'
    justificar.mutate(
      {
        recorrenciaId: itemJustificar.recorrenciaId,
        competencia: dados.competencia,
        requisicao: {
          tipo,
          descricao: justDescricao.trim(),
          ...(tipo === 'AlteracaoValor' ? { tipoAlteracaoValor: justAlteracao } : {}),
        },
      },
      {
        onSuccess: () => {
          setItemJustificar(null)
          setJustDescricao('')
        },
      },
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Recorrentes de {formatCompetencia(dados.competencia)}
        </CardTitle>
        <CardDescription>
          {String(dados.total)} ativa(s) · {String(dados.pagas)} paga(s) ·{' '}
          {String(dados.justificadas)} justificada(s) · {String(dados.pendentesJustificativa)}{' '}
          pendência(s) de justificativa.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {erroMutacao !== null ? (
          <Alert variant="destructive">
            <AlertCircleIcon aria-hidden="true" />
            <AlertTitle>Não foi possível atualizar a recorrência</AlertTitle>
            <AlertDescription>
              {isApiError(erroMutacao) ? problemDetailText(erroMutacao) : 'Tente novamente.'}
            </AlertDescription>
          </Alert>
        ) : null}

        {dados.itens.length === 0 ? (
          <EmptyState
            titulo="Nenhuma recorrência vigente neste mês"
            descricao="Marque uma transação como recorrente na aba Transações ou em Configurações → Planejamento."
          />
        ) : (
          <DataTable
            dados={dados.itens}
            chaveLinha={(item) => item.recorrenciaId}
            colunas={criarColunasRecorrenciasMes(
              (item) => {
                setItemVincular(item)
                setItemJustificar(null)
              },
              abrirJustificativa,
            )}
          />
        )}

        {itemJustificar !== null ? (
          <form className="space-y-2 rounded-lg border p-3" onSubmit={salvarJustificativa}>
            <p className="text-sm font-medium">
              Justificar &ldquo;{itemJustificar.descricao}&rdquo; (
              {itemJustificar.status === 'ValorAlterado'
                ? 'Alteração de valor'
                : 'Ausência no mês'}
              )
            </p>
            {itemJustificar.status === 'ValorAlterado' ? (
              <select
                aria-label="Tipo da alteração de valor"
                className={CLASSE_SELECT}
                value={justAlteracao ?? 'Pontual'}
                onChange={(e) => setJustAlteracao(e.target.value as TipoAlteracaoValor)}
              >
                <option value="Pontual">Pontual (só este mês)</option>
                <option value="Reajuste">Reajuste (atualizar valor daqui em diante)</option>
              </select>
            ) : null}
            <Input
              placeholder="Ex.: Internet paga pelo meu pai / Spotify cancelado por um mês"
              value={justDescricao}
              onChange={(e) => setJustDescricao(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setItemJustificar(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={justificar.isPending || justDescricao.trim() === ''}
              >
                {justificar.isPending ? 'Salvando…' : 'Salvar justificativa'}
              </Button>
            </div>
          </form>
        ) : null}

        {itemVincular !== null ? (
          <div className="space-y-2 rounded-lg border p-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">
                Vincular transação a &ldquo;{itemVincular.descricao}&rdquo;
              </p>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setItemVincular(null)}
              >
                Fechar
              </Button>
            </div>
            {candidatas.isPending ? (
              <Skeleton className="h-16" />
            ) : (candidatas.data ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhuma transação sem recorrência encontrada nesta conta e competência.
              </p>
            ) : (
              <ul className="divide-y text-sm">
                {(candidatas.data ?? []).map((trx) => (
                  <li key={trx.id} className="flex items-center justify-between py-1.5">
                    <div>
                      <div>{trx.nomeExibicao ?? trx.estabelecimento}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatarData(trx.dataCompra)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <MoneyText value={Number(trx.valor)} className="text-xs" />
                      <Button
                        type="button"
                        size="xs"
                        disabled={vincular.isPending}
                        onClick={() =>
                          vincular.mutate(
                            { recorrenciaId: itemVincular.recorrenciaId, transacaoId: trx.id },
                            { onSuccess: () => setItemVincular(null) },
                          )
                        }
                      >
                        Vincular
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
