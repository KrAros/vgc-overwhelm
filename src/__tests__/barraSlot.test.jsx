// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * Barra azioni dello slot: stesso ordine Importa → Esporta dell'intestazione del
 * team, e nomi scritti accanto alle icone. Che il nome si veda solo quando c'è
 * posto lo decide il CSS: verificato nel browser.
 */

import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import useCalcStore from '../store/useCalcStore'
import PokemonPanel from '../components/editor/SlotEditor.jsx'

beforeAll(() => caricaLingua('it'))

const iniziale = useCalcStore.getInitialState()
const copia = { ...iniziale }
afterEach(() => Object.assign(iniziale, copia))

describe('barra azioni dello slot', () => {
  it('Set personali, Duplica, Importa, Esporta, Elimina: icona e nome', () => {
    iniziale.team1 = [{ ...iniziale.team1[0], key: 'pikachu' }, ...iniziale.team1.slice(1)]
    const h = renderToStaticMarkup(<PokemonPanel team="team1" index={0} />)
    const barra = h.slice(h.indexOf('role="toolbar"'))
    const testi = [...barra.matchAll(/<button[^>]*>(.*?)<\/button>/gs)].slice(0, 5).map(m => m[1].replace(/<[^>]+>/g, ''))
    expect(testi).toEqual(['Set personali', 'Duplica', 'Importa', 'Esporta', 'Elimina'])
  })
})

describe('menu dei boost', () => {
  it('ogni voce ha il suo colore: verde i positivi, grigio lo zero, rosso i negativi', () => {
    iniziale.team1 = [{ ...iniziale.team1[0], key: 'pikachu', atkBoost: -1 }, ...iniziale.team1.slice(1)]
    const h = renderToStaticMarkup(<PokemonPanel team="team1" index={0} />)
    const classe = (v) => h.match(new RegExp(`<option class="([^"]*)" value="${v}"`))?.[1]
    expect([classe(2), classe(0), classe(-2)]).toEqual(['text-green-400', 'text-gray-400', 'text-red-400'])
  })
})
