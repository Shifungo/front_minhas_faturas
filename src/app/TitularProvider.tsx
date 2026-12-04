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

/**
 * Filtro global de titular da aplicação (`AD-10` / Fase 9.3).
 *
 * `null` representa a visão consolidada de todos os titulares do usuário.
 * Sincroniza com `?titularId=` na URL e lembra a última escolha em `localStorage`.
 */

export const PARAM_TITULAR = 'titularId'

const CHAVE_ARMAZENAMENTO = 'metagoal.titular.v1'

interface TitularContextValue {
  /** Identificador do titular ativo, ou `null` para visão consolidada. */
  readonly titularId: string | null
  /** Define (ou limpa, com `null`) o titular selecionado. */
  readonly definirTitularId: (titularId: string | null) => void
}

const TitularContext = createContext<TitularContextValue | null>(null)

function lerTitularArmazenado(): string | null {
  try {
    const valor = window.localStorage.getItem(CHAVE_ARMAZENAMENTO)
    return valor !== null && valor.trim() !== '' ? valor.trim() : null
  } catch {
    return null
  }
}

function gravarTitularArmazenado(titularId: string | null) {
  try {
    if (titularId === null) {
      window.localStorage.removeItem(CHAVE_ARMAZENAMENTO)
      return
    }

    window.localStorage.setItem(CHAVE_ARMAZENAMENTO, titularId)
  } catch {
    // Armazenamento indisponível (modo privado).
  }
}

export function TitularProvider({ children }: { children: ReactNode }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const titularDaUrl = searchParams.get(PARAM_TITULAR)
  const [titularId, setTitularId] = useState<string | null>(() =>
    titularDaUrl !== null && titularDaUrl.trim() !== ''
      ? titularDaUrl.trim()
      : lerTitularArmazenado(),
  )
  const ultimoTitularDaUrl = useRef<string | null>(titularDaUrl)

  useEffect(() => {
    const anterior = ultimoTitularDaUrl.current
    ultimoTitularDaUrl.current = titularDaUrl

    if (titularDaUrl === null || titularDaUrl.trim() === '' || anterior === titularDaUrl) {
      return
    }

    const normalizado = titularDaUrl.trim()
    setTitularId(normalizado)
    gravarTitularArmazenado(normalizado)
  }, [titularDaUrl])

  const definirTitularId = useCallback(
    (proximo: string | null) => {
      const normalizado = proximo !== null && proximo.trim() !== '' ? proximo.trim() : null

      setTitularId(normalizado)
      gravarTitularArmazenado(normalizado)

      setSearchParams(
        (atuais) => {
          const copia = new URLSearchParams(atuais)

          if (normalizado === null) {
            copia.delete(PARAM_TITULAR)
          } else {
            copia.set(PARAM_TITULAR, normalizado)
          }

          return copia
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const valor = useMemo<TitularContextValue>(
    () => ({ titularId, definirTitularId }),
    [titularId, definirTitularId],
  )

  return <TitularContext.Provider value={valor}>{children}</TitularContext.Provider>
}

export function useTitular(): TitularContextValue {
  const valor = useContext(TitularContext)

  if (valor === null) {
    throw new Error('useTitular deve ser usado dentro de <TitularProvider>.')
  }

  return valor
}
