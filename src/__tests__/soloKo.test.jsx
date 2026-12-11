// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * «Solo KO» mostra solo i KO garantiti, e nella cella non c'è più la scritta
 * KO / KO?: il verdetto resta nel nome accessibile e nel `title`.
 *
 * In SSR zustand legge `getInitialState()`: si scrive lì (come azioniAlPosto).
 */

import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import useCalcStore, { emptyPokemon } from '../store/useCalcStore'
import DamageTable from '../components/DamageTable.jsx'

beforeAll(() => caricaLingua('it'))

const iniziale = useCalcStore.getInitialState()
const copia = { ...iniziale }
afterEach(() => Object.assign(iniziale, copia))

const squadra = (slot) => [slot, ...Array(5).fill(null).map(emptyPokemon)]
const garchomp = () => ({ ...emptyPokemon(), key: 'garchomp', moves: ['earthquake', '', '', ''] })

/** Le due metà della cella T1·1 / T2·1, coi PS del difensore del T2 dati. */
function meta(ps, showKoOnly) {
  Object.assign(iniziale, {
    team1: squadra(garchomp()),
    team2: squadra({ ...garchomp(), moves: ['protect', '', '', ''], key: 'incineroar', ps }),
    showKoOnly,
  })
  const html = renderToStaticMarkup(<DamageTable onCellSelect={() => {}} />)
  const m = html.match(/<div[^>]*role="button"[^>]*aria-label="garchomp uses [^"]*"[^>]*>.*?<\/div>.*?<\/div>/s)
  if (!m) return null
  return {
    nome: m[0].match(/aria-label="([^"]*)"/)[1],
    title: m[0].match(/ title="([^"]*)"/)?.[1],
    nascosta: /class="[^"]*\binvisible\b/.test(m[0]),
    testo: m[0].replace(/<[^>]+>/g, ' '),
  }
}

// Terremoto di Garchomp su Incineroar, senza SP: 1 PS = KO certo; fra minimo e
// massimo dei tiri = KO possibile.
const CERTO = 1
const POSSIBILE = 127

describe('«Solo KO»', () => {
  it('i due casi di partenza sono davvero uno certo e uno possibile', () => {
    expect(meta(CERTO, false).nome).toContain('KO garantito')
    expect(meta(POSSIBILE, false).nome).toContain('KO possibile')
  })

  it('tiene il KO garantito', () => {
    expect(meta(CERTO, true).nascosta).toBe(false)
  })

  it('toglie il KO solo possibile', () => {
    expect(meta(POSSIBILE, true)).toBeNull()
  })
})

describe('la cella senza scritta KO', () => {
  it.each([[CERTO, 'KO garantito'], [POSSIBILE, 'KO possibile']])(
    'PS %i: niente testo «KO», ma «%s» nel nome accessibile e nel title', (ps, frase) => {
      const m = meta(ps, false)
      expect(m.testo).not.toMatch(/KO/)
      expect(m.testo).toContain('%')
      expect(m.nome).toContain(frase)
      expect(m.title).toContain(frase)
    })
})
