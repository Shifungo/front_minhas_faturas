import { AlertCircleIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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
  const [erroLocal, setErroLocal] = useState<string | null>(null)

  const listaCategorias = categorias.data ?? []
  const listaContas = contas.data ?? []
  const categoriaEfetiva = categoriaId !== '' ? categoriaId : (listaCategorias[0]?.id ?? '')

  function submeter(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    if (termo.trim() === '' || categoriaEfetiva === '') {
      setErroLocal('Informe o termo de busca e a categoria.')
      return
    }

    setErroLocal(null)
    criar.mutate(
      {
        termoBuscaOriginal: termo.trim(),
        categoriaId: categoriaEfetiva,
        nomeExibicao: nomeExibicao.trim() === '' ? null : nomeExibicao.trim(),
        contaId: contaId === '' ? null : contaId,
      },
      {
        onSuccess: () => {
          setTermo('')
          setNomeExibicao('')
          setContaId('')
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
              <Label htmlFor="regra-categoria">Categoria</Label>
              <select
                id="regra-categoria"
                className={CLASSE_SELECT}
                value={categoriaEfetiva}
                onChange={(evento) => setCategoriaId(evento.target.value)}
              >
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
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Termo</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Escopo</TableHead>
                    <TableHead>Origem</TableHead>
                    <TableHead className="text-right">Acertos</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {regras.data.map((regra) => (
                    <TableRow key={regra.id}>
                      <TableCell className="font-medium">{regra.termoBuscaOriginal}</TableCell>
                      <TableCell>{regra.categoriaNome}</TableCell>
                      <TableCell>{regra.contaNome ?? 'Global'}</TableCell>
                      <TableCell>{regra.origemRegra}</TableCell>
                      <TableCell className="text-right">{String(regra.acertos)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          disabled={remover.isPending}
                          onClick={() => remover.mutate(regra.id)}
                        >
                          <Trash2Icon aria-hidden="true" />
                          Desativar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
