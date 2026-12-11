// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/** L'immunità di tipo in matrice si legge nella lingua scelta. */

import { describe, it, expect, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import useCalcStore, { emptyPokemon } from '../store/useCalcStore'
import DamageTable from '../components/DamageTable.jsx'

const iniziale = useCalcStore.getInitialState()
const copia = { ...iniziale }
afterEach(() => Object.assign(iniziale, copia))

const squadra = (key, mossa) => [{ ...emptyPokemon(), key, moves: [mossa, '', '', ''] }, ...Array(5).fill(null).map(emptyPokemon)]

describe('immunità di tipo', () => {
  it.each([['it', 'Immune (tipo)'], ['en', 'Immune (type)']])('%s: %s', async (lingua, testo) => {
    await caricaLingua(lingua)
    Object.assign(iniziale, { team1: squadra('garchomp', 'earthquake'), team2: squadra('charizard', 'protect') })
    expect(renderToStaticMarkup(<DamageTable onCellSelect={() => {}} />)).toContain(testo)
  })
})
