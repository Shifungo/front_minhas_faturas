import { AlertCircleIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { DataTable, type ColunaDataTable } from '@/components/DataTable'
import { ErrorState } from '@/components/ErrorState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import type { CategoriaResposta, TipoCategoria } from '@/features/configuracoes/api'
import {
  useCategoriasCadastro,
  useCriarCategoria,
  useRemoverCategoria,
} from '@/features/configuracoes/queries'
import { isApiError, problemDetailText } from '@/lib/problem-details'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

const ROTULO_TIPO_CATEGORIA: Record<TipoCategoria, string> = {
  Despesa: 'Despesa',
  Receita: 'Receita',
  Transferencia: 'Transferência',
}

function criarColunasCategorias(
  nomePorId: ReadonlyMap<string, string>,
  removendo: boolean,
  aoRemover: (id: string) => void,
): readonly ColunaDataTable<CategoriaResposta>[] {
  return [
    {
      id: 'nome',
      cabecalho: 'Nome',
      ordenarPor: (categoria) => categoria.nome,
      classeCelula: 'font-medium',
      celula: (categoria) => categoria.nome,
    },
    {
      id: 'tipo',
      cabecalho: 'Tipo',
      ordenarPor: (categoria) => ROTULO_TIPO_CATEGORIA[categoria.tipo],
      celula: (categoria) => ROTULO_TIPO_CATEGORIA[categoria.tipo],
    },
    {
      id: 'categoriaPai',
      cabecalho: 'Categoria pai',
      ordenarPor: (categoria) =>
        categoria.categoriaPaiId === null ? null : (nomePorId.get(categoria.categoriaPaiId) ?? null),
      celula: (categoria) =>
        categoria.categoriaPaiId === null ? '—' : (nomePorId.get(categoria.categoriaPaiId) ?? '—'),
    },
    {
      id: 'essencial',
      cabecalho: 'Essencial',
      ordenarPor: (categoria) => categoria.essencial,
      celula: (categoria) => (categoria.essencial ? 'Sim' : 'Não'),
    },
    {
      id: 'sistema',
      cabecalho: 'Sistema',
      ordenarPor: (categoria) => categoria.sistema,
      celula: (categoria) => (categoria.sistema ? 'Sim' : 'Não'),
    },
    {
      id: 'acoes',
      cabecalho: 'Ações',
      alinhamento: 'right',
      celula: (categoria) =>
        categoria.sistema ? (
          <span className="text-xs text-muted-foreground">Protegida</span>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-label={`Desativar ${categoria.nome}`}
            disabled={removendo}
            onClick={() => aoRemover(categoria.id)}
          >
            <Trash2Icon aria-hidden="true" />
            Desativar
          </Button>
        ),
    },
  ]
}

export function CategoriasTab() {
  const categorias = useCategoriasCadastro()
  const criar = useCriarCategoria()
  const remover = useRemoverCategoria()

  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState<TipoCategoria>('Despesa')
  const [essencial, setEssencial] = useState(false)
  const [categoriaPaiId, setCategoriaPaiId] = useState('')
  const [erroLocal, setErroLocal] = useState<string | null>(null)

  function submeter(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    if (nome.trim() === '') {
      setErroLocal('Informe o nome da categoria.')
      return
    }

    setErroLocal(null)
    criar.mutate(
      {
        nome: nome.trim(),
        tipo,
        essencial,
        ordem: 100,
        categoriaPaiId: categoriaPaiId === '' ? null : categoriaPaiId,
      },
      {
        onSuccess: () => {
          setNome('')
          setCategoriaPaiId('')
        },
      },
    )
  }

  if (categorias.isPending) {
    return <Skeleton className="h-48 w-full" />
  }

  if (categorias.isError) {
    return <ErrorState erro={categorias.error} aoTentarNovamente={() => void categorias.refetch()} />
  }

  const nomePorId = new Map(categorias.data.map((c) => [c.id, c.nome]))
  const erroMutacao = criar.error ?? remover.error
  const colunas = criarColunasCategorias(nomePorId, remover.isPending, (id) => remover.mutate(id))

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Nova categoria</CardTitle>
          <CardDescription>
            Categorias de sistema são protegidas pela API; as demais podem ser criadas e desativadas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={submeter} noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="cat-nome">Nome</Label>
              <Input
                id="cat-nome"
                value={nome}
                placeholder="Ex.: Pets"
                onChange={(evento) => setNome(evento.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-tipo">Tipo</Label>
              <select
                id="cat-tipo"
                className={CLASSE_SELECT}
                value={tipo}
                onChange={(evento) => setTipo(evento.target.value as TipoCategoria)}
              >
                <option value="Despesa">Despesa</option>
                <option value="Receita">Receita</option>
                <option value="Transferencia">Transferência</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-pai">Categoria pai</Label>
              <select
                id="cat-pai"
                className={CLASSE_SELECT}
                value={categoriaPaiId}
                onChange={(evento) => setCategoriaPaiId(evento.target.value)}
              >
                <option value="">Nenhuma (raiz)</option>
                {categorias.data.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-1.5">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={essencial}
                  onChange={(evento) => setEssencial(evento.target.checked)}
                />
                Essencial
              </label>
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <Button type="submit" disabled={criar.isPending}>
                <PlusIcon aria-hidden="true" />
                {criar.isPending ? 'Salvando…' : 'Adicionar categoria'}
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
              <AlertTitle>Falha ao salvar categoria</AlertTitle>
              <AlertDescription>
                {isApiError(erroMutacao) ? problemDetailText(erroMutacao) : 'Tente novamente.'}
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Categorias</CardTitle>
          <CardDescription>{categorias.data.length} categoria(s) ativa(s).</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            dados={categorias.data}
            colunas={colunas}
            chaveLinha={(categoria) => categoria.id}
            testId="configuracoes-categorias"
          />
        </CardContent>
      </Card>
    </div>
  )
}
