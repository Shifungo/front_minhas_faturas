import { useState, type FormEvent } from 'react'
import { ShoppingCartIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  rotuloContaCatalogo,
  type CategoriaCatalogo,
  type ContaCatalogo,
  type TitularCatalogo,
} from '@/lib/api/catalogo'
import type { RequisicaoCompra } from '@/features/compras/api'
import {
  PARCELAS_MAXIMAS,
  PARCELAS_MINIMAS,
  esquemaCompra,
  mensagensDeErro,
} from '@/features/compras/validacao'

const CLASSE_SELECT =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50'

interface CamposCompra {
  readonly contaId: string
  readonly categoriaId: string
  readonly estabelecimento: string
  readonly dataCompra: string
  readonly totalParcelas: string
  readonly valorTotal: string
  readonly competenciaPrimeiraParcela: string
}

function camposIniciais(competencia: string | null): CamposCompra {
  return {
    contaId: '',
    categoriaId: '',
    estabelecimento: '',
    dataCompra: '',
    totalParcelas: '',
    valorTotal: '',
    competenciaPrimeiraParcela: competencia ?? '',
  }
}

interface CompraFormProps {
  readonly contas: readonly ContaCatalogo[]
  readonly categorias: readonly CategoriaCatalogo[]
  readonly titulares?: readonly TitularCatalogo[]
  readonly competencia: string | null
  readonly enviando: boolean
  readonly aoEnviar: (requisicao: RequisicaoCompra) => void
}

/**
 * Registro de compra parcelada.
 *
 * A tela só valida o formato do payload; quantas parcelas cabem no orçamento e
 * em que competência cada uma cai é decisão da API (`docs/08-frontend.md` §9,
 * regra 8).
 */
export function CompraForm({
  contas,
  categorias,
  titulares = [],
  competencia,
  enviando,
  aoEnviar,
}: CompraFormProps) {
  const [campos, setCampos] = useState<CamposCompra>(() => camposIniciais(competencia))
  const [erros, setErros] = useState<Record<string, string>>({})

  function alterar(campo: keyof CamposCompra, valor: string) {
    setCampos((atual) => ({ ...atual, [campo]: valor }))
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    const resultado = esquemaCompra.safeParse(campos)

    if (!resultado.success) {
      setErros(mensagensDeErro(resultado.error))
      return
    }

    setErros({})
    const dados = resultado.data
    aoEnviar({
      contaId: dados.contaId,
      categoriaId: dados.categoriaId,
      estabelecimento: dados.estabelecimento,
      dataCompra: dados.dataCompra,
      totalParcelas: dados.totalParcelas,
      valorTotal: dados.valorTotal,
      competenciaPrimeiraParcela:
        dados.competenciaPrimeiraParcela === '' ? null : dados.competenciaPrimeiraParcela,
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nova compra parcelada</CardTitle>
        <CardDescription>
          As parcelas são geradas pela API a partir da competência da primeira parcela. Repetir a
          mesma compra devolve conflito sem duplicar parcelas.
        </CardDescription>
      </CardHeader>

      <form onSubmit={enviar} noValidate>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="compra-conta">Conta</Label>
            <select
              id="compra-conta"
              className={CLASSE_SELECT}
              value={campos.contaId}
              onChange={(evento) => alterar('contaId', evento.target.value)}
            >
              <option value="">Selecione a conta</option>
              {contas.map((conta) => (
                <option key={conta.id} value={conta.id}>
                  {rotuloContaCatalogo(conta, titulares)}
                </option>
              ))}
            </select>
            {erros.contaId ? <p className="text-xs text-destructive">{erros.contaId}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="compra-categoria">Categoria</Label>
            <select
              id="compra-categoria"
              className={CLASSE_SELECT}
              value={campos.categoriaId}
              onChange={(evento) => alterar('categoriaId', evento.target.value)}
            >
              <option value="">Selecione a categoria</option>
              {categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nome}
                </option>
              ))}
            </select>
            {erros.categoriaId ? (
              <p className="text-xs text-destructive">{erros.categoriaId}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="compra-estabelecimento">Estabelecimento</Label>
            <Input
              id="compra-estabelecimento"
              type="text"
              value={campos.estabelecimento}
              onChange={(evento) => alterar('estabelecimento', evento.target.value)}
            />
            {erros.estabelecimento ? (
              <p className="text-xs text-destructive">{erros.estabelecimento}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="compra-data">Data da compra</Label>
            <Input
              id="compra-data"
              type="date"
              value={campos.dataCompra}
              onChange={(evento) => alterar('dataCompra', evento.target.value)}
            />
            {erros.dataCompra ? (
              <p className="text-xs text-destructive">{erros.dataCompra}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="compra-valor">Valor total</Label>
            <Input
              id="compra-valor"
              type="text"
              inputMode="decimal"
              value={campos.valorTotal}
              onChange={(evento) => alterar('valorTotal', evento.target.value)}
            />
            {erros.valorTotal ? (
              <p className="text-xs text-destructive">{erros.valorTotal}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="compra-parcelas">Parcelas</Label>
            <Input
              id="compra-parcelas"
              type="text"
              inputMode="numeric"
              value={campos.totalParcelas}
              onChange={(evento) => alterar('totalParcelas', evento.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Entre {PARCELAS_MINIMAS} e {PARCELAS_MAXIMAS} parcelas.
            </p>
            {erros.totalParcelas ? (
              <p className="text-xs text-destructive">{erros.totalParcelas}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="compra-competencia">Competência da primeira parcela</Label>
            <Input
              id="compra-competencia"
              type="month"
              value={campos.competenciaPrimeiraParcela}
              onChange={(evento) => alterar('competenciaPrimeiraParcela', evento.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Em branco: a API usa o mês da data da compra.
            </p>
            {erros.competenciaPrimeiraParcela ? (
              <p className="text-xs text-destructive">{erros.competenciaPrimeiraParcela}</p>
            ) : null}
          </div>
        </CardContent>

        <CardFooter className="justify-end">
          <Button type="submit" disabled={enviando}>
            <ShoppingCartIcon aria-hidden="true" />
            {enviando ? 'Registrando…' : 'Registrar compra'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
