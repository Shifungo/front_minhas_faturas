import { useState, type ChangeEvent, type FormEvent } from 'react'
import { PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  rotuloContaCatalogo,
  type CategoriaCatalogo,
  type ContaCatalogo,
  type TitularCatalogo,
} from '@/lib/api/catalogo'
import { formatCompetencia } from '@/lib/competencia'
import type { RequisicaoLancamento } from '@/features/lancamentos/api'
import { esquemaLancamento, mensagensDeErro } from '@/features/lancamentos/validacao'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

interface CamposLancamento {
  contaId: string
  categoriaId: string
  data: string
  valor: string
  estabelecimento: string
  formaPagamento: string
  observacao: string
}

/** Data de hoje em `AAAA-MM-DD` local, usada apenas como valor inicial do input. */
function dataDeHoje(): string {
  const agora = new Date()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-${dia}`
}

function camposIniciais(contaId: string): CamposLancamento {
  return {
    contaId,
    categoriaId: '',
    data: dataDeHoje(),
    valor: '',
    estabelecimento: '',
    formaPagamento: '',
    observacao: '',
  }
}

interface LancamentoFormProps {
  readonly contas: readonly ContaCatalogo[]
  readonly categorias: readonly CategoriaCatalogo[]
  readonly titulares?: readonly TitularCatalogo[]
  readonly competencia: string | null
  readonly enviando: boolean
  readonly aoEnviar: (requisicao: RequisicaoLancamento) => void
}

/**
 * Registro rápido do dia a dia.
 *
 * O formulário apenas valida o formato e envia; a categoria final, a
 * competência e o resultado da conciliação vêm da API (`§9`, regra 8).
 */
export function LancamentoForm({
  contas,
  categorias,
  titulares = [],
  competencia,
  enviando,
  aoEnviar,
}: LancamentoFormProps) {
  const [campos, setCampos] = useState<CamposLancamento>(() =>
    camposIniciais(contas[0]?.id ?? ''),
  )
  const [erros, setErros] = useState<Record<string, string>>({})

  function alterar(campo: keyof CamposLancamento) {
    return (evento: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const valor = evento.target.value
      setCampos((atual) => ({ ...atual, [campo]: valor }))
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    const resultado = esquemaLancamento.safeParse(campos)
    if (!resultado.success) {
      setErros(mensagensDeErro(resultado.error))
      return
    }

    setErros({})
    const dados = resultado.data
    aoEnviar({
      contaId: dados.contaId,
      categoriaId: dados.categoriaId === '' ? null : dados.categoriaId,
      data: dados.data,
      valor: dados.valor,
      estabelecimento: dados.estabelecimento.trim() === '' ? null : dados.estabelecimento.trim(),
      formaPagamento: dados.formaPagamento.trim() === '' ? null : dados.formaPagamento.trim(),
      observacao: dados.observacao.trim() === '' ? null : dados.observacao.trim(),
    })
    setCampos((atual) => ({
      ...atual,
      valor: '',
      estabelecimento: '',
      formaPagamento: '',
      observacao: '',
    }))
  }

  const competenciaExibida =
    competencia === null ? 'competência padrão da API' : formatCompetencia(competencia)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Novo lançamento</CardTitle>
        <CardDescription>
          Registre o que não passa pela fatura. A API concilia sozinha quando o score é alto, sugere
          nos casos intermediários e devolve o status final em {competenciaExibida}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={enviar} noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="lancamento-conta">Conta</Label>
            <select
              id="lancamento-conta"
              className={CLASSE_SELECT}
              value={campos.contaId}
              onChange={alterar('contaId')}
            >
              <option value="">Selecione…</option>
              {contas.map((conta) => (
                <option key={conta.id} value={conta.id}>
                  {rotuloContaCatalogo(conta, titulares)}
                </option>
              ))}
            </select>
            {erros.contaId ? <p className="text-xs text-destructive">{erros.contaId}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lancamento-data">Data</Label>
            <Input
              id="lancamento-data"
              type="date"
              value={campos.data}
              onChange={alterar('data')}
            />
            {erros.data ? <p className="text-xs text-destructive">{erros.data}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lancamento-valor">Valor</Label>
            <Input
              id="lancamento-valor"
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={campos.valor}
              onChange={alterar('valor')}
            />
            {erros.valor ? <p className="text-xs text-destructive">{erros.valor}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lancamento-estabelecimento">Estabelecimento</Label>
            <Input
              id="lancamento-estabelecimento"
              type="text"
              placeholder="Padaria, farmácia, posto…"
              value={campos.estabelecimento}
              onChange={alterar('estabelecimento')}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lancamento-categoria">Categoria</Label>
            <select
              id="lancamento-categoria"
              className={CLASSE_SELECT}
              value={campos.categoriaId}
              onChange={alterar('categoriaId')}
            >
              <option value="">Sem categoria</option>
              {categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lancamento-forma">Forma de pagamento</Label>
            <Input
              id="lancamento-forma"
              type="text"
              placeholder="Pix, débito, dinheiro…"
              value={campos.formaPagamento}
              onChange={alterar('formaPagamento')}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="lancamento-observacao">Observação</Label>
            <Textarea
              id="lancamento-observacao"
              rows={2}
              value={campos.observacao}
              onChange={alterar('observacao')}
            />
          </div>

          <div className="sm:col-span-2">
            <Button type="submit" disabled={enviando || contas.length === 0}>
              <PlusIcon aria-hidden="true" />
              {enviando ? 'Registrando…' : 'Registrar lançamento'}
            </Button>
            {contas.length === 0 ? (
              <p className="pt-2 text-xs text-muted-foreground">
                Nenhuma conta disponível no catálogo.
              </p>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
