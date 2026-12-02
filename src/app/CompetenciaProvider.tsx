import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useSearchParams } from 'react-router-dom'
import { isCompetencia } from '@/lib/competencia'

/**
 * Competência ativa da aplicação.
 *
 * A URL (`?competencia=AAAA-MM`) é a fonte da verdade: links mensais carregam a
 * competência desejada. A última escolha é lembrada em `localStorage` para que
 * abrir o painel direto em `/` retome o mês em que o usuário estava.
 *
 * O cliente nunca calcula competência: apenas transporta o valor `AAAA-MM`
 * escolhido no seletor (input nativo `month`) e deixa o backend decidir quando
 * a competência é omitida (`docs/08-frontend.md` §6 e §9).
 */

export const PARAM_COMPETENCIA = 'competencia'

const CHAVE_ARMAZENAMENTO = 'metagoal.competencia.v1'

interface CompetenciaContextValue {
  /** Competência `AAAA-MM` ativa, ou `null` quando o backend deve decidir. */
  readonly competencia: string | null
  /** Define (ou limpa, com `null`) a competência ativa. */
  readonly definirCompetencia: (competencia: string | null) => void
}

const CompetenciaContext = createContext<CompetenciaContextValue | null>(null)

function lerCompetenciaArmazenada(): string | null {
  try {
    const valor = window.localStorage.getItem(CHAVE_ARMAZENAMENTO)
    return valor !== null && isCompetencia(valor) ? valor : null
  } catch {
    return null
  }
}

function gravarCompetenciaArmazenada(competencia: string | null) {
  try {
    if (competencia === null) {
      window.localStorage.removeItem(CHAVE_ARMAZENAMENTO)
      return
    }

    window.localStorage.setItem(CHAVE_ARMAZENAMENTO, competencia)
  } catch {
    // Armazenamento indisponível (modo privado): a competência vive só na URL.
  }
}

export function CompetenciaProvider({ children }: { children: ReactNode }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const competenciaDaUrl = searchParams.get(PARAM_COMPETENCIA)
  const [competencia, setCompetencia] = useState<string | null>(() =>
    competenciaDaUrl !== null && isCompetencia(competenciaDaUrl)
      ? competenciaDaUrl
      : lerCompetenciaArmazenada(),
  )
  const ultimaCompetenciaDaUrl = useRef<string | null>(competenciaDaUrl)

  // Navegação com `?competencia=` (links mensais) sobrepõe o estado local.
  // Só reagimos a mudanças na URL — nunca ao próprio estado — para que limpar a
  // competência não seja desfeito pelo valor antigo que ainda está na URL.
  useEffect(() => {
    const anterior = ultimaCompetenciaDaUrl.current
    ultimaCompetenciaDaUrl.current = competenciaDaUrl

    if (competenciaDaUrl === null || !isCompetencia(competenciaDaUrl)) {
      return
    }

    if (anterior === competenciaDaUrl) {
      return
    }

    setCompetencia(competenciaDaUrl)
    gravarCompetenciaArmazenada(competenciaDaUrl)
  }, [competenciaDaUrl])

  const definirCompetencia = useCallback(
    (proxima: string | null) => {
      const normalizada = proxima !== null && isCompetencia(proxima) ? proxima : null

      setCompetencia(normalizada)
      gravarCompetenciaArmazenada(normalizada)

      setSearchParams(
        (atuais) => {
          const copia = new URLSearchParams(atuais)

          if (normalizada === null) {
            copia.delete(PARAM_COMPETENCIA)
          } else {
            copia.set(PARAM_COMPETENCIA, normalizada)
          }

          return copia
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const valor = useMemo<CompetenciaContextValue>(
    () => ({ competencia, definirCompetencia }),
    [competencia, definirCompetencia],
  )

  return <CompetenciaContext.Provider value={valor}>{children}</CompetenciaContext.Provider>
}

export function useCompetencia(): CompetenciaContextValue {
  const valor = useContext(CompetenciaContext)

  if (valor === null) {
    throw new Error('useCompetencia deve ser usado dentro de <CompetenciaProvider>.')
  }

  return valor
}
