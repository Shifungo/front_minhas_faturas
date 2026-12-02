import { useState, type ChangeEvent, type FormEvent } from 'react'
import { CalculatorIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatCompetencia } from '@/lib/competencia'
import type { RequisicaoSimulacaoCompra } from '@/features/consultor/api'
import {
  PARCELAS_MAXIMAS,
  PARCELAS_MINIMAS,
  esquemaSimulacao,
  mensagensDeErro,
} from '@/features/consultor/validacao'

interface CamposSimulacao {
  descricao: string
  valorTotal: string
  numParcelas: string
  competenciaInicio: string
}

function camposIniciais(competencia: string | null): CamposSimulacao {
  return {
    descricao: '',
    valorTotal: '',
    numParcelas: '',
    competenciaInicio: competencia ?? '',
  }
}

interface SimulacaoFormProps {
  readonly competencia: string | null
  readonly enviando: boolean
  readonly aoEnviar: (requisicao: RequisicaoSimulacaoCompra) => void
}

/**
 * Simulação de compra (`docs/04-api.md` §4.8).
 *
 * O formulário apenas valida o formato e envia. O veredito, os meses críticos,
 * o comprometimento da renda e as alternativas são calculados pelo
 * `AvaliadorCompra` no backend — a tela nunca reproduz essa regra
 * (`docs/08-frontend.md` §9, regra 8).
 */
export function SimulacaoForm({ competencia, enviando, aoEnviar }: SimulacaoFormProps) {
  const [campos, setCampos] = useState<CamposSimulacao>(() => camposIniciais(competencia))
  const [erros, setErros] = useState<Record<string, string>>({})

  function alterar(campo: keyof CamposSimulacao) {
    return (evento: ChangeEvent<HTMLInputElement>) => {
      const valor = evento.target.value
      setCampos((atual) => ({ ...atual, [campo]: valor }))
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()

    const resultado = esquemaSimulacao.safeParse(campos)
    if (!resultado.success) {
      setErros(mensagensDeErro(resultado.error))
      return
    }

    setErros({})
    const dados = resultado.data
    aoEnviar({
      descricao: dados.descricao === '' ? null : dados.descricao,
      valorTotal: dados.valorTotal,
      numParcelas: dados.numParcelas,
      competenciaInicio: dados.competenciaInicio === '' ? null : dados.competenciaInicio,
    })
  }

  const competenciaExibida =
    campos.competenciaInicio === ''
      ? competencia === null
        ? 'competência corrente da API'
        : formatCompetencia(competencia)
      : formatCompetencia(campos.competenciaInicio)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Simular compra</CardTitle>
        <CardDescription>
          Informe o valor e o parcelamento. O veredito considera os {PARCELAS_MINIMAS} a{' '}
          {PARCELAS_MAXIMAS} meses seguintes a partir da competência selecionada (
          {competenciaExibida}); a primeira parcela cai em{' '}
          {campos.competenciaInicio === '' ? 'competência corrente' : competenciaExibida}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={enviar} noValidate>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="simulacao-descricao">Descrição</Label>
            <Input
              id="simulacao-descricao"
              type="text"
              placeholder="Notebook, geladeira, viagem…"
              value={campos.descricao}
              onChange={alterar('descricao')}
            />
            {erros.descricao ? <p className="text-xs text-destructive">{erros.descricao}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="simulacao-valor">Valor total</Label>
            <Input
              id="simulacao-valor"
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={campos.valorTotal}
              onChange={alterar('valorTotal')}
            />
            {erros.valorTotal ? (
              <p className="text-xs text-destructive">{erros.valorTotal}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="simulacao-parcelas">Parcelas</Label>
            <Input
              id="simulacao-parcelas"
              type="text"
              inputMode="numeric"
              placeholder="12"
              value={campos.numParcelas}
              onChange={alterar('numParcelas')}
            />
            {erros.numParcelas ? (
              <p className="text-xs text-destructive">{erros.numParcelas}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="simulacao-competencia">Competência da primeira parcela</Label>
            <Input
              id="simulacao-competencia"
              type="month"
              value={campos.competenciaInicio}
              onChange={alterar('competenciaInicio')}
            />
            {erros.competenciaInicio ? (
              <p className="text-xs text-destructive">{erros.competenciaInicio}</p>
            ) : null}
          </div>

          <div className="flex items-end">
            <Button type="submit" disabled={enviando}>
              <CalculatorIcon aria-hidden="true" />
              {enviando ? 'Simulando…' : 'Simular compra'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
