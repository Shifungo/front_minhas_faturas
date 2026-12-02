import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { CompetenciaProvider, useCompetencia } from '@/app/CompetenciaProvider'

const CHAVE_ARMAZENAMENTO = 'metagoal.competencia.v1'

function Sonda() {
  const { competencia, definirCompetencia } = useCompetencia()
  const localizacao = useLocation()

  return (
    <div>
      <p data-testid="valor">{competencia ?? 'nenhuma'}</p>
      <p data-testid="busca">{localizacao.search}</p>
      <button type="button" onClick={() => definirCompetencia('2026-03')}>
        escolher
      </button>
      <button type="button" onClick={() => definirCompetencia(null)}>
        limpar
      </button>
    </div>
  )
}

function montar(entrada = '/revisao') {
  return render(
    <MemoryRouter initialEntries={[entrada]}>
      <CompetenciaProvider>
        <Sonda />
      </CompetenciaProvider>
    </MemoryRouter>,
  )
}

describe('CompetenciaProvider', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('começa sem competência quando não há URL nem armazenamento', () => {
    montar()

    expect(screen.getByTestId('valor')).toHaveTextContent('nenhuma')
    expect(screen.getByTestId('busca')).toHaveTextContent('')
  })

  it('usa a competência da URL como fonte da verdade', () => {
    montar('/revisao?competencia=2026-01')

    expect(screen.getByTestId('valor')).toHaveTextContent('2026-01')
  })

  it('ignora competência inválida na URL', () => {
    montar('/revisao?competencia=2026-13')

    expect(screen.getByTestId('valor')).toHaveTextContent('nenhuma')
  })

  it('espelha a escolha na URL e no armazenamento', async () => {
    const usuario = userEvent.setup()
    montar()

    await usuario.click(screen.getByRole('button', { name: 'escolher' }))

    expect(screen.getByTestId('valor')).toHaveTextContent('2026-03')
    expect(screen.getByTestId('busca')).toHaveTextContent('competencia=2026-03')
    expect(window.localStorage.getItem(CHAVE_ARMAZENAMENTO)).toBe('2026-03')
  })

  it('limpa a competência da URL e do armazenamento', async () => {
    const usuario = userEvent.setup()
    montar('/revisao?competencia=2026-01')

    await usuario.click(screen.getByRole('button', { name: 'limpar' }))

    expect(screen.getByTestId('valor')).toHaveTextContent('nenhuma')
    expect(screen.getByTestId('busca')).not.toHaveTextContent('competencia=')
    expect(window.localStorage.getItem(CHAVE_ARMAZENAMENTO)).toBeNull()
  })

  it('retoma a competência guardada quando a URL não traz nenhuma', () => {
    window.localStorage.setItem(CHAVE_ARMAZENAMENTO, '2026-02')

    montar()

    expect(screen.getByTestId('valor')).toHaveTextContent('2026-02')
  })
})
