// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * Matrice sul telefono: da 100 in su il numero non ha decimali ed è arrotondato
 * in giù (non inventa mai un KO). Da 721 px resta il numero di sempre.
 * La visibilità la decide il CSS: qui si leggono i due testi.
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

const squadra = (key, mossa) => [{ ...emptyPokemon(), key, moves: [mossa, '', '', ''] }, ...Array(5).fill(null).map(emptyPokemon)]

describe('matrice sul telefono', () => {
  it('da 100% in su: intero arrotondato in giù sul telefono, decimale sul desktop', () => {
    Object.assign(iniziale, { team1: squadra('charizard', 'flamethrower'), team2: squadra('scizor', 'protect') })
    const html = renderToStaticMarkup(<DamageTable onCellSelect={() => {}} />)
    const [, desktop] = html.match(/data-massimo="true"[^>]*>([\d.]+)%/)
    const [, telefono] = html.match(/data-telefono="true"[^>]*>([\d.]+)%/)
    expect(Number(desktop)).toBeGreaterThan(100)
    expect(desktop).toContain('.')
    expect(telefono).toBe(String(Math.floor(Number(desktop))))
  })

  it('sotto 100% il numero è uno solo', () => {
    Object.assign(iniziale, { team1: squadra('charizard', 'flamethrower'), team2: squadra('incineroar', 'protect') })
    expect(renderToStaticMarkup(<DamageTable onCellSelect={() => {}} />)).not.toContain('data-telefono')
  })
})
