import { AlertCircleIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { MoneyText } from '@/components/MoneyText'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  useCriarDespesaRecorrente,
  useCriarMeta,
  useCriarOrcamento,
  useCriarPrevisto,
  useCriarReceitaRecorrente,
  useDespesasRecorrentes,
  useMetas,
  useOrcamentos,
  usePrevistos,
  useReceitasRecorrentes,
  useRemoverDespesaRecorrente,
  useRemoverMeta,
  useRemoverOrcamento,
  useRemoverPrevisto,
  useRemoverReceitaRecorrente,
} from '@/features/configuracoes/queries'
import { isApiError, problemDetailText } from '@/lib/problem-details'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

function hojeIso(): string {
  const agora = new Date()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-${dia}`
}

function competenciaAtualIso(): string {
  const agora = new Date()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}`
}

export function PlanejamentoTab() {
  const contas = useContasCadastro()
  const categorias = useCategoriasCadastro()
  const despesas = useDespesasRecorrentes()
  const receitas = useReceitasRecorrentes()
  const previstos = usePrevistos()
  const orcamentos = useOrcamentos()
  const metas = useMetas()

  const criarDespesa = useCriarDespesaRecorrente()
  const removerDespesa = useRemoverDespesaRecorrente()
  const criarReceita = useCriarReceitaRecorrente()
  const removerReceita = useRemoverReceitaRecorrente()
  const criarPrevisto = useCriarPrevisto()
  const removerPrevisto = useRemoverPrevisto()
  const criarOrcamento = useCriarOrcamento()
  const removerOrcamento = useRemoverOrcamento()
  const criarMeta = useCriarMeta()
  const removerMeta = useRemoverMeta()

  const listaContas = contas.data ?? []
  const listaCategorias = categorias.data ?? []
  const contaPadrao = listaContas[0]?.id ?? ''
  const categoriaPadrao = listaCategorias[0]?.id ?? ''

  const [despDesc, setDespDesc] = useState('')
  const [despValor, setDespValor] = useState('')
  const [despDia, setDespDia] = useState('10')

  const [recDesc, setRecDesc] = useState('')
  const [recValor, setRecValor] = useState('')
  const [recDia, setRecDia] = useState('5')

  const [prevDesc, setPrevDesc] = useState('')
  const [prevValor, setPrevValor] = useState('')
  const [prevData, setPrevData] = useState(hojeIso)

  const [orcComp, setOrcComp] = useState(competenciaAtualIso)
  const [orcCat, setOrcCat] = useState('')
  const [orcLimite, setOrcLimite] = useState('')

  const [metaNome, setMetaNome] = useState('')
  const [metaAlvo, setMetaAlvo] = useState('')
  const [metaAporte, setMetaAporte] = useState('')
  const [metaData, setMetaData] = useState(hojeIso)

  const erroMutacao =
    criarDespesa.error ??
    removerDespesa.error ??
    criarReceita.error ??
    removerReceita.error ??
    criarPrevisto.error ??
    removerPrevisto.error ??
    criarOrcamento.error ??
    removerOrcamento.error ??
    criarMeta.error ??
    removerMeta.error

  function adicionarDespesa(e: FormEvent) {
    e.preventDefault()
    if (despDesc.trim() === '' || contaPadrao === '' || categoriaPadrao === '') return
    criarDespesa.mutate(
      {
        descricao: despDesc.trim(),
        valor: Number(despValor.replace(',', '.')),
        diaVencimento: Number(despDia),
        contaId: contaPadrao,
        categoriaId: categoriaPadrao,
        tipo: 'Fixa',
        periodicidade: 'Mensal',
        vigenciaInicio: hojeIso(),
        geraFaturaNoCartao: false,
      },
      {
        onSuccess: () => {
          setDespDesc('')
          setDespValor('')
        },
      },
    )
  }

  function adicionarReceita(e: FormEvent) {
    e.preventDefault()
    if (recDesc.trim() === '' || contaPadrao === '' || categoriaPadrao === '') return
    criarReceita.mutate(
      {
        descricao: recDesc.trim(),
        valor: Number(recValor.replace(',', '.')),
        diaRecebimento: Number(recDia),
        contaId: contaPadrao,
        categoriaId: categoriaPadrao,
        periodicidade: 'Mensal',
        vigenciaInicio: hojeIso(),
      },
      {
        onSuccess: () => {
          setRecDesc('')
          setRecValor('')
        },
      },
    )
  }

  function adicionarPrevisto(e: FormEvent) {
    e.preventDefault()
    if (prevDesc.trim() === '' || categoriaPadrao === '') return
    criarPrevisto.mutate(
      {
        descricao: prevDesc.trim(),
        valor: Number(prevValor.replace(',', '.')),
        data: prevData,
        tipo: 'Despesa',
        categoriaId: categoriaPadrao,
      },
      {
        onSuccess: () => {
          setPrevDesc('')
          setPrevValor('')
        },
      },
    )
  }

  function adicionarOrcamento(e: FormEvent) {
    e.preventDefault()
    const categoriaEscolhida = orcCat !== '' ? orcCat : categoriaPadrao
    if (orcComp.trim() === '' || categoriaEscolhida === '') return
    criarOrcamento.mutate(
      {
        competencia: orcComp.trim(),
        categoriaId: categoriaEscolhida,
        valorLimite: Number(orcLimite.replace(',', '.')),
        alertaPercentual: 80,
      },
      { onSuccess: () => setOrcLimite('') },
    )
  }

  function adicionarMeta(e: FormEvent) {
    e.preventDefault()
    if (metaNome.trim() === '') return
    criarMeta.mutate(
      {
        nome: metaNome.trim(),
        valorAlvo: Number(metaAlvo.replace(',', '.')),
        aporteMensal: Number((metaAporte || '0').replace(',', '.')),
        dataAlvo: metaData,
        contaId: contaPadrao === '' ? null : contaPadrao,
      },
      {
        onSuccess: () => {
          setMetaNome('')
          setMetaAlvo('')
          setMetaAporte('')
        },
      },
    )
  }

  return (
    <div className="space-y-4">
      {erroMutacao !== null ? (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertTitle>Falha no planejamento</AlertTitle>
          <AlertDescription>
            {isApiError(erroMutacao) ? problemDetailText(erroMutacao) : 'Tente novamente.'}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Despesas recorrentes</CardTitle>
            <CardDescription>{(despesas.data ?? []).length} ativa(s).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <form className="grid gap-2 sm:grid-cols-4" onSubmit={adicionarDespesa}>
              <Input
                placeholder="Descrição"
                value={despDesc}
                onChange={(e) => setDespDesc(e.target.value)}
                className="sm:col-span-2"
              />
              <Input
                placeholder="Valor"
                inputMode="decimal"
                value={despValor}
                onChange={(e) => setDespValor(e.target.value)}
              />
              <Input
                type="number"
                min={1}
                max={31}
                placeholder="Dia"
                value={despDia}
                onChange={(e) => setDespDia(e.target.value)}
              />
              <div className="sm:col-span-4">
                <Button type="submit" size="sm" disabled={criarDespesa.isPending || contaPadrao === ''}>
                  <PlusIcon aria-hidden="true" />
                  Adicionar despesa
                </Button>
              </div>
            </form>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Dia</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="text-right">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(despesas.data ?? []).map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.descricao}</TableCell>
                    <TableCell>{String(item.diaVencimento)}</TableCell>
                    <TableCell className="text-right">
                      <MoneyText value={Number(item.valor)} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => removerDespesa.mutate(item.id)}
                      >
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Receitas recorrentes</CardTitle>
            <CardDescription>{(receitas.data ?? []).length} ativa(s).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <form className="grid gap-2 sm:grid-cols-4" onSubmit={adicionarReceita}>
              <Input
                placeholder="Descrição"
                value={recDesc}
                onChange={(e) => setRecDesc(e.target.value)}
                className="sm:col-span-2"
              />
              <Input
                placeholder="Valor"
                inputMode="decimal"
                value={recValor}
                onChange={(e) => setRecValor(e.target.value)}
              />
              <Input
                type="number"
                min={1}
                max={31}
                placeholder="Dia"
                value={recDia}
                onChange={(e) => setRecDia(e.target.value)}
              />
              <div className="sm:col-span-4">
                <Button type="submit" size="sm" disabled={criarReceita.isPending || contaPadrao === ''}>
                  <PlusIcon aria-hidden="true" />
                  Adicionar receita
                </Button>
              </div>
            </form>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Dia</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="text-right">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(receitas.data ?? []).map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.descricao}</TableCell>
                    <TableCell>{String(item.diaRecebimento)}</TableCell>
                    <TableCell className="text-right">
                      <MoneyText value={Number(item.valor)} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => removerReceita.mutate(item.id)}
                      >
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Previstos pontuais</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form className="space-y-2" onSubmit={adicionarPrevisto}>
              <Input
                placeholder="Descrição (ex.: IPVA)"
                value={prevDesc}
                onChange={(e) => setPrevDesc(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="Valor"
                  inputMode="decimal"
                  value={prevValor}
                  onChange={(e) => setPrevValor(e.target.value)}
                />
                <Input
                  type="date"
                  value={prevData}
                  onChange={(e) => setPrevData(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm" disabled={criarPrevisto.isPending}>
                <PlusIcon aria-hidden="true" />
                Adicionar previsto
              </Button>
            </form>
            <ul className="space-y-1 text-sm">
              {(previstos.data ?? []).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    {item.descricao} ({item.data})
                  </span>
                  <span className="flex items-center gap-1">
                    <MoneyText value={Number(item.valor)} />
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => removerPrevisto.mutate(item.id)}
                    >
                      <Trash2Icon aria-hidden="true" />
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Orçamentos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form className="space-y-2" onSubmit={adicionarOrcamento}>
              <div className="space-y-1">
                <Label htmlFor="orc-cat">Categoria</Label>
                <select
                  id="orc-cat"
                  className={CLASSE_SELECT}
                  value={orcCat || categoriaPadrao}
                  onChange={(e) => setOrcCat(e.target.value)}
                >
                  {listaCategorias.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="AAAA-MM"
                  value={orcComp}
                  onChange={(e) => setOrcComp(e.target.value)}
                />
                <Input
                  placeholder="Limite"
                  inputMode="decimal"
                  value={orcLimite}
                  onChange={(e) => setOrcLimite(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm" disabled={criarOrcamento.isPending}>
                <PlusIcon aria-hidden="true" />
                Adicionar orçamento
              </Button>
            </form>
            <ul className="space-y-1 text-sm">
              {(orcamentos.data ?? []).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    {item.categoriaNome} ({item.competencia})
                  </span>
                  <span className="flex items-center gap-1">
                    <MoneyText value={Number(item.valorLimite)} />
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => removerOrcamento.mutate(item.id)}
                    >
                      <Trash2Icon aria-hidden="true" />
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Metas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form className="space-y-2" onSubmit={adicionarMeta}>
              <Input
                placeholder="Nome da meta"
                value={metaNome}
                onChange={(e) => setMetaNome(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="Alvo (R$)"
                  inputMode="decimal"
                  value={metaAlvo}
                  onChange={(e) => setMetaAlvo(e.target.value)}
                />
                <Input
                  placeholder="Aporte/mês"
                  inputMode="decimal"
                  value={metaAporte}
                  onChange={(e) => setMetaAporte(e.target.value)}
                />
              </div>
              <Input
                type="date"
                value={metaData}
                onChange={(e) => setMetaData(e.target.value)}
              />
              <Button type="submit" size="sm" disabled={criarMeta.isPending}>
                <PlusIcon aria-hidden="true" />
                Adicionar meta
              </Button>
            </form>
            <ul className="space-y-1 text-sm">
              {(metas.data ?? []).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{item.nome}</span>
                  <span className="flex items-center gap-1">
                    <MoneyText value={Number(item.valorAlvo)} />
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => removerMeta.mutate(item.id)}
                    >
                      <Trash2Icon aria-hidden="true" />
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
