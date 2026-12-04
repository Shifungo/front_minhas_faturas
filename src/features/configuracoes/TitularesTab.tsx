import { AlertCircleIcon, PencilIcon, PlusIcon, RotateCcwIcon, UserXIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import type { TitularResposta } from '@/features/configuracoes/api'
import { useCriarTitular, useEditarTitular, useTitulares } from '@/features/configuracoes/queries'
import { isApiError, problemDetailText } from '@/lib/problem-details'

/**
 * Gestão de titulares (`AD-10` / Fase 9.3).
 *
 * `ehProprio` é sempre visível e imutável na UI: identifica o titular dono do
 * sistema e não pode ser desativado.
 */
interface ContextoColunasTitulares {
  readonly editandoId: string | null
  readonly editNome: string
  readonly editObservacao: string
  readonly salvando: boolean
  readonly setEditNome: (valor: string) => void
  readonly setEditObservacao: (valor: string) => void
  readonly iniciarEdicao: (titular: TitularResposta) => void
  readonly cancelarEdicao: () => void
  readonly aoSalvarEdicao: (id: string) => void
  readonly alternarAtivo: (titular: TitularResposta) => void
}

function criarColunasTitulares(
  ctx: ContextoColunasTitulares,
): readonly ColunaDataTable<TitularResposta>[] {
  return [
    {
      id: 'nome',
      cabecalho: 'Nome',
      ordenarPor: (titular) => titular.nome,
      classeCelula: 'font-medium',
      celula: (titular) =>
        ctx.editandoId === titular.id ? (
          <Input
            aria-label="Editar nome do titular"
            value={ctx.editNome}
            onChange={(e) => ctx.setEditNome(e.target.value)}
          />
        ) : (
          titular.nome
        ),
    },
    {
      id: 'papel',
      cabecalho: 'Papel',
      ordenarPor: (titular) => (titular.ehProprio ? 'Principal (Proprietário)' : 'Familiar / Outro'),
      celula: (titular) =>
        titular.ehProprio ? (
          <Badge variant="default">Principal (Proprietário)</Badge>
        ) : (
          <Badge variant="outline">Familiar / Outro</Badge>
        ),
    },
    {
      id: 'observacao',
      cabecalho: 'Observação',
      ordenarPor: (titular) => titular.observacao,
      classeCelula: 'text-muted-foreground',
      celula: (titular) =>
        ctx.editandoId === titular.id ? (
          <Input
            aria-label="Editar observação do titular"
            value={ctx.editObservacao}
            onChange={(e) => ctx.setEditObservacao(e.target.value)}
          />
        ) : (
          (titular.observacao ?? '—')
        ),
    },
    {
      id: 'situacao',
      cabecalho: 'Situação',
      ordenarPor: (titular) => titular.ativo,
      celula: (titular) => (
        <Badge variant={titular.ativo ? 'secondary' : 'outline'}>
          {titular.ativo ? 'Ativo' : 'Inativo'}
        </Badge>
      ),
    },
    {
      id: 'acoes',
      cabecalho: 'Ações',
      alinhamento: 'right',
      celula: (titular) => {
        const estaEditando = ctx.editandoId === titular.id
        return (
          <div className="flex justify-end gap-1">
            {estaEditando ? (
              <>
                <Button
                  type="button"
                  size="xs"
                  disabled={ctx.salvando || ctx.editNome.trim() === ''}
                  onClick={() => ctx.aoSalvarEdicao(titular.id)}
                >
                  Salvar
                </Button>
                <Button type="button" size="xs" variant="ghost" onClick={ctx.cancelarEdicao}>
                  Cancelar
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => ctx.iniciarEdicao(titular)}
                >
                  <PencilIcon aria-hidden="true" />
                  Editar
                </Button>
                {!titular.ehProprio ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    disabled={ctx.salvando}
                    onClick={() => ctx.alternarAtivo(titular)}
                  >
                    {titular.ativo ? (
                      <>
                        <UserXIcon aria-hidden="true" />
                        Desativar
                      </>
                    ) : (
                      <>
                        <RotateCcwIcon aria-hidden="true" />
                        Reativar
                      </>
                    )}
                  </Button>
                ) : null}
              </>
            )}
          </div>
        )
      },
    },
  ]
}

export function TitularesTab() {
  const titulares = useTitulares(true)
  const criar = useCriarTitular()
  const editar = useEditarTitular()

  const [nome, setNome] = useState('')
  const [observacao, setObservacao] = useState('')

  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [editNome, setEditNome] = useState('')
  const [editObservacao, setEditObservacao] = useState('')

  function iniciarEdicao(titular: TitularResposta) {
    setEditandoId(titular.id)
    setEditNome(titular.nome)
    setEditObservacao(titular.observacao ?? '')
  }

  function cancelarEdicao() {
    setEditandoId(null)
    setEditNome('')
    setEditObservacao('')
  }

  function aoCriar(evento: FormEvent) {
    evento.preventDefault()
    if (nome.trim() === '') return

    criar.mutate(
      {
        nome: nome.trim(),
        observacao: observacao.trim() === '' ? null : observacao.trim(),
      },
      {
        onSuccess: () => {
          setNome('')
          setObservacao('')
        },
      },
    )
  }

  function aoSalvarEdicao(id: string) {
    if (editNome.trim() === '') return

    const obsLimpa = editObservacao.trim()
    editar.mutate(
      {
        id,
        requisicao: {
          nome: editNome.trim(),
          observacao: obsLimpa === '' ? null : obsLimpa,
          limparObservacao: obsLimpa === '',
        },
      },
      {
        onSuccess: () => cancelarEdicao(),
      },
    )
  }

  function alternarAtivo(titular: TitularResposta) {
    editar.mutate({
      id: titular.id,
      requisicao: { ativo: !titular.ativo, limparObservacao: false },
    })
  }

  if (titulares.isError) {
    return <ErrorState erro={titulares.error} aoTentarNovamente={() => void titulares.refetch()} />
  }

  const erroMutacao = criar.error ?? editar.error
  const itens = titulares.data ?? []

  const colunas = criarColunasTitulares({
    editandoId,
    editNome,
    editObservacao,
    salvando: editar.isPending,
    setEditNome,
    setEditObservacao,
    iniciarEdicao,
    cancelarEdicao,
    aoSalvarEdicao,
    alternarAtivo,
  })

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Novo titular</CardTitle>
          <CardDescription>
            Cadastre pessoas cujas contas entram no seu controle familiar. O titular principal já é
            marcado como proprietário e não pode ser alterado pela interface.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-3" onSubmit={aoCriar}>
            <div className="space-y-1">
              <Label htmlFor="titular-nome">Nome</Label>
              <Input
                id="titular-nome"
                placeholder="Ex.: Maria Silva"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="titular-obs">Observação (opcional)</Label>
              <Input
                id="titular-obs"
                placeholder="Ex.: Cônjuge, cartão adicional..."
                maxLength={500}
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
              />
            </div>

            <div className="sm:col-span-3">
              <Button type="submit" size="sm" disabled={criar.isPending || nome.trim() === ''}>
                <PlusIcon aria-hidden="true" />
                {criar.isPending ? 'Salvando…' : 'Adicionar titular'}
              </Button>
            </div>
          </form>

          {erroMutacao !== null ? (
            <Alert variant="destructive" className="mt-3">
              <AlertCircleIcon aria-hidden="true" />
              <AlertTitle>Falha ao salvar titular</AlertTitle>
              <AlertDescription>
                {isApiError(erroMutacao) ? problemDetailText(erroMutacao) : 'Tente novamente.'}
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Titulares cadastrados</CardTitle>
          <CardDescription>{itens.length} titular(es) no escopo do usuário.</CardDescription>
        </CardHeader>
        <CardContent>
          {titulares.isPending ? (
            <Skeleton className="h-32 w-full" />
          ) : itens.length === 0 ? (
            <EmptyState
              titulo="Nenhum titular cadastrado"
              descricao="Cadastre o primeiro titular no formulário acima."
            />
          ) : (
            <DataTable dados={itens} colunas={colunas} chaveLinha={(titular) => titular.id} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
