// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/** Interruttore base ↔ Mega dello slot. */

import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import useCalcStore from '../store/useCalcStore'
import PokemonPanel from '../components/editor/SlotEditor.jsx'
import { cambioForma } from '../lib/formaMega.js'

const slot = (key, item = null, ability = null) => ({ key, item, ability })
const dopo = (s) => ({ ...s, ...cambioForma(s) })

describe('cambioForma', () => {
  it('base con la sua pietra → Mega, con l’abilità della Mega', () => {
    const s = dopo(slot('charizard', 'charizardite y', 'solar-power'))
    expect([s.key, s.item, s.ability]).toEqual(['charizard-mega-y', 'charizardite y', 'drought'])
  })

  it('andata e ritorno ritrova l’abilità di partenza', () => {
    const s = dopo(dopo(slot('lucario', 'lucarionite', 'inner-focus')))
    expect([s.key, s.ability]).toEqual(['lucario', 'inner-focus'])
  })

  it('niente bottone senza pietra, o con la pietra di un altro', () => {
    expect(cambioForma(slot('latias'))).toBeNull()
    expect(cambioForma(slot('latias', 'latiosite'))).toBeNull()
    expect(cambioForma(slot('', 'latiasite'))).toBeNull()
  })

  it('Mega importata senza strumento: torna base e prende la sua pietra', () => {
    const s = dopo(slot('latias-mega', null, 'levitate'))
    expect([s.key, s.item]).toEqual(['latias', 'latiasite'])
    expect(dopo(s).key).toBe('latias-mega')
  })

  it('Mega senza pietra in anagrafica: torna base e basta', () => {
    const s = dopo(slot('lucario-mega-z'))
    expect([s.key, s.item]).toEqual(['lucario', null])
    expect(cambioForma(s)).toBeNull()
  })

  it('la Floettite vale sulla Floette Eterna, non sulla Floette', () => {
    expect(cambioForma(slot('floette', 'floettite'))).toBeNull()
    expect(dopo(slot('floette-eternal', 'floettite')).key).toBe('floette-mega')
    expect(dopo(slot('floette-mega', 'floettite')).key).toBe('floette-eternal')
  })

  it('Meowstic femmina torna femmina', () => {
    const s = slot('meowstic-f', 'meowsticite')
    expect(dopo(dopo(s)).key).toBe('meowstic-f')
  })
})

describe('slot', () => {
  beforeAll(() => caricaLingua('it'))
  const iniziale = useCalcStore.getInitialState()
  const copia = { ...iniziale }
  afterEach(() => { Object.assign(iniziale, copia); useCalcStore.setState(copia) })

  it('cambiaForma tiene mosse, SP, natura e boost', () => {
    useCalcStore.setState({ team1: [{ ...copia.team1[0], key: 'latias', item: 'latiasite', nature: 'timid', sps: [20, 0, 2, 12, 0, 32], moves: ['protect', null, null, null], spaBoost: 2 }, ...copia.team1.slice(1)] })
    useCalcStore.getState().cambiaForma('team1', 0)
    expect(useCalcStore.getState().team1[0]).toMatchObject({ key: 'latias-mega', item: 'latiasite', nature: 'timid', sps: [20, 0, 2, 12, 0, 32], moves: ['protect', null, null, null], spaBoost: 2 })
  })

  const bottone = (key, item) => {
    iniziale.team1 = [{ ...copia.team1[0], key, item }, ...copia.team1.slice(1)]
    // Lo sprite è il bottone: niente riga in più sotto i tipi.
    const h = renderToStaticMarkup(<PokemonPanel team="team1" index={0} />)
    return h.match(/<button[^>]*aria-label="Forma Mega"[^>]*aria-pressed="(\w+)"[^>]*><img/)?.[1] ?? null
  }

  it('il bottone c’è solo quando serve, premuto in forma Mega', () => {
    expect([bottone('latias', null), bottone('latias', 'latiasite'), bottone('latias-mega', null)]).toEqual([null, 'false', 'true'])
  })
})
