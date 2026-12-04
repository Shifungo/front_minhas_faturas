import { AlertCircleIcon, BanIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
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
import type { CategoriaRegraResposta } from '@/features/configuracoes/api'
import {
  useCategoriasCadastro,
  useContasCadastro,
  useCriarRegra,
  useRegrasCadastro,
  useRemoverRegra,
} from '@/features/configuracoes/queries'
import { isApiError, problemDetailText } from '@/lib/problem-details'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

function criarColunasRegras(
  removendo: boolean,
  aoRemover: (id: string) => void,
): readonly ColunaDataTable<CategoriaRegraResposta>[] {
  return [
    {
      id: 'termo',
      cabecalho: 'Termo na fatura',
      ordenarPor: (regra) => regra.termoBuscaOriginal,
      classeCelula: 'font-mono text-xs',
      celula: (regra) => regra.termoBuscaOriginal,
    },
    {
      id: 'nomeExibicao',
      cabecalho: 'Nome exibido',
      ordenarPor: (regra) => regra.nomeExibicao,
      classeCelula: 'font-medium',
      celula: (regra) => regra.nomeExibicao,
    },
    {
      id: 'categoria',
      cabecalho: 'Categoria',
      ordenarPor: (regra) => regra.categoriaNome,
      celula: (regra) => regra.categoriaNome ?? '—',
    },
    {
      id: 'recorrencia',
      cabecalho: 'Recorrência',
      ordenarPor: (regra) => regra.recorrenciaDescricao,
      classeCelula: 'text-xs text-muted-foreground',
      celula: (regra) => regra.recorrenciaDescricao ?? '—',
    },
    {
      id: 'calculos',
      cabecalho: 'Cálculos',
      ordenarPor: (regra) => Boolean(regra.ignorarEmCalculos),
      celula: (regra) =>
        regra.ignorarEmCalculos ? (
          <Badge variant="outline" className="gap-1 text-xs">
            <BanIcon className="size-3" aria-hidden="true" />
            Ignorar
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground">Considerar</span>
        ),
    },
    {
      id: 'escopo',
      cabecalho: 'Escopo',
      ordenarPor: (regra) => regra.contaNome ?? 'Todas as contas',
      celula: (regra) => regra.contaNome ?? 'Todas as contas',
    },
    {
      id: 'acertos',
      cabecalho: 'Acertos',
      alinhamento: 'right',
      ordenarPor: (regra) => Number(regra.acertos),
      celula: (regra) => String(regra.acertos),
    },
    {
      id: 'acoes',
      cabecalho: 'Ações',
      alinhamento: 'right',
      celula: (regra) => (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={removendo}
          onClick={() => aoRemover(regra.id)}
        >
          <Trash2Icon aria-hidden="true" />
          Desativar
        </Button>
      ),
    },
  ]
}

export function RegrasTab() {
  const regras = useRegrasCadastro()
  const categorias = useCategoriasCadastro()
  const contas = useContasCadastro()
  const criar = useCriarRegra()
  const remover = useRemoverRegra()

  const [termo, setTermo] = useState('')
  const [nomeExibicao, setNomeExibicao] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [contaId, setContaId] = useState('')
  const [ignorarEmCalculos, setIgnorarEmCalculos] = useState(false)
  const [erroLocal, setErroLocal] = useState<string | null>(null)

  const listaCategorias = categorias.data ?? []
  const listaContas = contas.data ?? []

  const colunas = useMemo(
    () => criarColunasRegras(remover.isPending, (id) => remover.mutate(id)),
    [remover],
  )

  function submeter(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    if (
      termo.trim() === '' ||
      (categoriaId === '' && nomeExibicao.trim() === '' && !ignorarEmCalculos)
    ) {
      setErroLocal(
        'Informe o termo na fatura e ao menos um efeito: categoria, nome de exibição ou ignorar nos cálculos.',
      )
      return
    }

    setErroLocal(null)
    criar.mutate(
      {
        termoBuscaOriginal: termo.trim(),
        categoriaId: categoriaId === '' ? null : categoriaId,
        nomeExibicao: nomeExibicao.trim() === '' ? null : nomeExibicao.trim(),
        contaId: contaId === '' ? null : contaId,
        ignorarEmCalculos,
      },
      {
        onSuccess: () => {
          setTermo('')
          setNomeExibicao('')
          setCategoriaId('')
          setContaId('')
          setIgnorarEmCalculos(false)
        },
      },
    )
  }

  if (regras.isPending) {
    return <Skeleton className="h-48 w-full" />
  }

  if (regras.isError) {
    return <ErrorState erro={regras.error} aoTentarNovamente={() => void regras.refetch()} />
  }

  const erroMutacao = criar.error ?? remover.error

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Nova regra determinística</CardTitle>
          <CardDescription>
            Regras manuais rodam antes da IA e evitam que estabelecimentos conhecidos voltem à fila.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={submeter} noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="regra-termo">Termo na fatura</Label>
              <Input
                id="regra-termo"
                value={termo}
                placeholder="Ex.: UBER *TRIP"
                onChange={(evento) => setTermo(evento.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="regra-categoria">Categoria (opcional)</Label>
              <select
                id="regra-categoria"
                className={CLASSE_SELECT}
                value={categoriaId}
                onChange={(evento) => setCategoriaId(evento.target.value)}
              >
                <option value="">Sem categoria</option>
                {listaCategorias.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="regra-conta">Conta (opcional)</Label>
              <select
                id="regra-conta"
                className={CLASSE_SELECT}
                value={contaId}
                onChange={(evento) => setContaId(evento.target.value)}
              >
                <option value="">Todas as contas</option>
                {listaContas.map((conta) => (
                  <option key={conta.id} value={conta.id}>
                    {conta.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="regra-exibicao">Nome de exibição</Label>
              <Input
                id="regra-exibicao"
                value={nomeExibicao}
                placeholder="Opcional"
                onChange={(evento) => setNomeExibicao(evento.target.value)}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label className="flex items-center gap-2 text-sm">
                <input
                  id="regra-ignorar"
                  type="checkbox"
                  checked={ignorarEmCalculos}
                  onChange={(evento) => setIgnorarEmCalculos(evento.target.checked)}
                />
                <span>Ignorar nos cálculos</span>
                <span className="text-xs text-muted-foreground">
                  (transações que casarem com este termo nascem excluídas da soma da fatura,
                  relatórios e fluxo de caixa)
                </span>
              </label>
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <Button type="submit" disabled={criar.isPending}>
                <PlusIcon aria-hidden="true" />
                {criar.isPending ? 'Salvando…' : 'Adicionar regra'}
              </Button>
            </div>
          </form>

          {erroLocal !== null ? (
            <Alert variant="destructive" className="mt-3">
              <AlertCircleIcon aria-hidden="true" />
              <AlertTitle>Dados inválidos</AlertTitle>
              <AlertDescription>{erroLocal}</AlertDescription>
            </Alert>
          ) : null}

          {erroMutacao !== null ? (
            <Alert variant="destructive" className="mt-3">
              <AlertCircleIcon aria-hidden="true" />
              <AlertTitle>Falha ao salvar regra</AlertTitle>
              <AlertDescription>
                {isApiError(erroMutacao) ? problemDetailText(erroMutacao) : 'Tente novamente.'}
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Regras ativas</CardTitle>
          <CardDescription>{regras.data.length} regra(s) cadastrada(s).</CardDescription>
        </CardHeader>
        <CardContent>
          {regras.data.length === 0 ? (
            <EmptyState
              titulo="Nenhuma regra cadastrada"
              descricao="Crie uma regra acima ou corrija um item na fila de revisão."
            />
          ) : (
            <DataTable
              dados={regras.data}
              colunas={colunas}
              chaveLinha={(regra) => regra.id}
              testId="configuracoes-regras"
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
