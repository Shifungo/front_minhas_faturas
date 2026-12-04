import { AlertCircleIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { MoneyText } from '@/components/MoneyText'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  useCategoriasCadastro,
  useContasCadastro,
  useCriarMeta,
  useCriarOrcamento,
  useCriarPrevisto,
  useMetas,
  useOrcamentos,
  usePrevistos,
  useRemoverMeta,
  useRemoverOrcamento,
  useRemoverPrevisto,
  useTitulares,
} from '@/features/configuracoes/queries'
import { RecorrenciasConfigSection } from '@/features/configuracoes/RecorrenciasConfigSection'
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
  const titulares = useTitulares(false)
  const previstos = usePrevistos()
  const orcamentos = useOrcamentos()
  const metas = useMetas()

  const criarPrevisto = useCriarPrevisto()
  const removerPrevisto = useRemoverPrevisto()
  const criarOrcamento = useCriarOrcamento()
  const removerOrcamento = useRemoverOrcamento()
  const criarMeta = useCriarMeta()
  const removerMeta = useRemoverMeta()

  const listaContas = contas.data ?? []
  const listaCategorias = categorias.data ?? []
  const listaTitulares = titulares.data ?? []
  const contaPadrao = listaContas[0]?.id ?? ''
  const categoriaPadrao = listaCategorias[0]?.id ?? ''

  const [prevDesc, setPrevDesc] = useState('')
  const [prevValor, setPrevValor] = useState('')
  const [prevData, setPrevData] = useState(hojeIso)
  const [prevTitularId, setPrevTitularId] = useState('')

  const [orcComp, setOrcComp] = useState(competenciaAtualIso)
  const [orcCat, setOrcCat] = useState('')
  const [orcLimite, setOrcLimite] = useState('')

  const [metaNome, setMetaNome] = useState('')
  const [metaAlvo, setMetaAlvo] = useState('')
  const [metaAporte, setMetaAporte] = useState('')
  const [metaData, setMetaData] = useState(hojeIso)
  const [metaTitularId, setMetaTitularId] = useState('')

  const erroMutacao =
    criarPrevisto.error ??
    removerPrevisto.error ??
    criarOrcamento.error ??
    removerOrcamento.error ??
    criarMeta.error ??
    removerMeta.error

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
        titularId: prevTitularId === '' ? null : prevTitularId,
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
        titularId: metaTitularId === '' ? null : metaTitularId,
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

      <RecorrenciasConfigSection titulares={listaTitulares} />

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
              <select
                aria-label="Titular do lançamento previsto"
                className={CLASSE_SELECT}
                value={prevTitularId}
                onChange={(e) => setPrevTitularId(e.target.value)}
              >
                <option value="">Compartilhado (todos)</option>
                {listaTitulares.map((titular) => (
                  <option key={titular.id} value={titular.id}>
                    {titular.nome}
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm" disabled={criarPrevisto.isPending}>
                <PlusIcon aria-hidden="true" />
                Adicionar previsto
              </Button>
            </form>
            <ul className="space-y-1 text-sm">
              {(previstos.data ?? []).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    {item.descricao} ({item.data} · {item.titularNome ?? 'Compartilhado'})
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
              <select
                aria-label="Titular da meta"
                className={CLASSE_SELECT}
                value={metaTitularId}
                onChange={(e) => setMetaTitularId(e.target.value)}
              >
                <option value="">Compartilhado (todos)</option>
                {listaTitulares.map((titular) => (
                  <option key={titular.id} value={titular.id}>
                    {titular.nome}
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm" disabled={criarMeta.isPending}>
                <PlusIcon aria-hidden="true" />
                Adicionar meta
              </Button>
            </form>
            <ul className="space-y-1 text-sm">
              {(metas.data ?? []).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    {item.nome} ({item.titularNome ?? 'Compartilhado'})
                  </span>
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
