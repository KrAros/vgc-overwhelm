// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * Il cumulativo nella matrice: «+» sulle metà sommabili, ① e ②, suggerimento.
 *
 * Niente jsdom: si renderizza `DamageTable` con `react-dom/server` e la
 * selezione arriva dall'indirizzo (`#c=…`), che lo stato legge al montaggio.
 * I team si seminano in localStorage PRIMA dell'import dello store (vedi
 * `prestazioni.test.jsx`: in SSR un `setState` successivo non arriva).
 */

import { describe, it, expect, beforeAll } from 'vitest'
import it_ from '../locales/it.json'
import en from '../locales/en.json'

const slot = (key, moves) => ({
  key, moves, sps: [4, 4, 4, 4, 4, 4], nature: 'adamant', ability: null, item: null,
  atkBoost: 0, defBoost: 0, spAtkBoost: 0, spDefBoost: 0, speBoost: 0,
  abilityFlags: {}, lastRespectsKOs: 0,
})
const TEAM_1 = ['garchomp', 'incineroar', 'rillaboom', 'amoonguss', 'dragonite', 'flutter-mane']
  .map(k => slot(k, ['earthquake', 'flamethrower']))
// Colonna 5 vuota: le due direzioni hanno così un numero diverso di metà
// sommabili (t1: 5 righe, t2: 4 colonne piene), e un asse invertito si vede.
const TEAM_2 = ['gholdengo', 'chi-yu', 'kingambit', 'iron-hands', 'ogerpon']
  .map(k => slot(k, ['shadow ball', 'icy wind']))
  .concat([{ key: null }])

const memoria = new Map([['vgc-overwhelm-teams', JSON.stringify({ team1: TEAM_1, team2: TEAM_2 })]])
globalThis.localStorage = {
  getItem: k => (memoria.has(k) ? memoria.get(k) : null),
  setItem: (k, v) => memoria.set(k, String(v)),
  removeItem: k => memoria.delete(k),
}
globalThis.window = globalThis.window || {}
globalThis.window.location = { search: '', origin: 'http://test', pathname: '/', hash: '' }

let React, renderToString, DamageTable
beforeAll(async () => {
  React = (await import('react')).default
  renderToString = (await import('react-dom/server')).renderToString
  await import('../i18n.js')
  DamageTable = (await import('../components/DamageTable.jsx')).default
})

/** Rende la matrice con la selezione scritta nell'indirizzo. */
function rendi(hash) {
  globalThis.window.location.hash = hash
  const html = renderToString(React.createElement(DamageTable, {}))
  return {
    piu: (html.match(/aria-hidden="true" class="absolute[^"]*">\+<\/span>/g) || []).length,
    numeri: [...html.matchAll(/class="absolute top-1 right-1[^"]*">([12])<\/span>/g)].map(m => m[1]).join(''),
    suggerimento: [it_, en].some(l => html.includes(l.ui.cumulative_hint)),
    celle: (html.match(/role="button"/g) || []).length,
    html,
  }
}

describe('matrice — segni del cumulativo', () => {
  it('senza selezione: niente «+», niente numeri, niente suggerimento', () => {
    const r = rendi('')
    expect(r.celle).toBe(60) // controllo: la semina è arrivata, 30 celle piene × 2 metà
    expect(r).toMatchObject({ piu: 0, numeri: '', suggerimento: false })
  })

  it('dopo la prima: «+» sullo stesso difensore, e il suggerimento', () => {
    // verso t1: il difensore è la colonna 1, sommabili le altre cinque righe
    expect(rendi('#c=0.1.t1')).toMatchObject({ piu: 5, numeri: '', suggerimento: true })
    // verso t2: il difensore è la riga 0, sommabili le altre colonne piene (0, 2, 3, 4)
    expect(rendi('#c=0.1.t2')).toMatchObject({ piu: 4, numeri: '', suggerimento: true })
  })

  it('a cumulativo attivo: ① e ②, il «+» e il suggerimento spariscono', () => {
    expect(rendi('#c=0.1.t1&c2=2.1.t1')).toMatchObject({ piu: 0, numeri: '12', suggerimento: false })
  })

  // Telefono (XX): a 360 px la metà è larga 47 px e il bollino accanto al numero andava a capo.
  // Ora sta nell'angolo in alto a sinistra e, a cumulativo attivo, i numeri di TUTTE le metà
  // scendono di 3 px insieme (restano allineati). La misura vera è in `prova:telefono`.
  it('telefono: bollino nell\'angolo, numeri più bassi solo a cumulativo attivo', () => {
    const attivo = rendi('#c=0.1.t1&c2=2.1.t1').html
    const spento = rendi('').html
    expect(attivo).not.toContain('max-[721px]:static')
    expect(attivo.match(/class="absolute top-1 right-1[^"]*max-\[721px\]:left-0\.5/g)).toHaveLength(2)
    expect(attivo.match(/max-\[721px\]:pt-\[3px\]/g)).toHaveLength(60)
    expect(spento).not.toContain('max-[721px]:pt-[3px]')
  })
})
