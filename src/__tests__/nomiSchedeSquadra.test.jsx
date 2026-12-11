// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/** Le schede degli slot mostrano il nome vero, non il pezzo prima del primo trattino. */

import { describe, it, expect, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import useCalcStore, { emptyPokemon } from '../store/useCalcStore'
import TeamEditor from '../components/editor/index.jsx'

const iniziale = useCalcStore.getInitialState()
const copia = { ...iniziale }
afterEach(() => Object.assign(iniziale, copia))

describe('nomi nelle schede squadra', () => {
  it.each([
    ['flutter-mane', 'Flutter Mane'],
    ['chi-yu', 'Chi-Yu'],
    ['iron-hands', 'Iron Hands'],
    ['charizard-mega-y', 'Charizard M·Y'],
  ])('%s → %s, con il nome intero nel title', (key, atteso) => {
    Object.assign(iniziale, { team1: [{ ...emptyPokemon(), key }, ...Array(5).fill(null).map(emptyPokemon)] })
    const html = renderToStaticMarkup(<TeamEditor team="team1" />)
    expect(html).toContain(`>${atteso}</span>`)
    expect(html).toMatch(/<button[^>]*title="[^"]+"/)
  })
})
