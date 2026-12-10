// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * La selezione della matrice nasce dall'indirizzo (`#c=…`) e lo scrive.
 *
 * ─── IL CONFINE, DICHIARATO ────────────────────────────────────────────────
 * Il progetto non ha jsdom: qui si testano le funzioni pure di
 * `lib/selezioneVoce.js` che `DamageTable` usa. Il cablaggio nel componente
 * (che il click e l'effetto di montaggio le chiamino davvero, e che il
 * ripristino non passi da `handleSelect` e quindi non cambi il meteo) NON è
 * coperto: si verifica a mano nel browser.
 */

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { costruisciMatrice } from '../lib/matrice.js'
import {
  creaVoce, prossimaSelezione, selezioneDaIndirizzo, scriviIndirizzo, selezioneOrfana,
} from '../lib/selezioneVoce.js'

const slot = (key, ability, moves) => ({
  key, moves, ability,
  sps: [4, 4, 4, 4, 4, 4], nature: 'modest', item: null,
  atkBoost: 0, defBoost: 0, spAtkBoost: 0, spDefBoost: 0, speBoost: 0,
  abilityFlags: {}, lastRespectsKOs: 0,
})
const M1 = ['heat wave', 'solar beam']
const M2 = ['shadow ball', 'icy wind']

// Torkoal (Drought) in riga 4: aprirlo da link non deve accendere il sole.
const TEAM_1 = ['garchomp', 'incineroar', 'rillaboom', 'amoonguss', 'torkoal', 'flutter-mane']
  .map(k => slot(k, k === 'torkoal' ? 'drought' : null, M1))
const TEAM_2 = ['gholdengo', 'chi-yu', 'kingambit', 'iron-hands', 'ogerpon']
  .map(k => slot(k, null, M2))
  .concat([{ key: null }]) // colonna 5 vuota: celle null
const MATRICE = costruisciMatrice(TEAM_1, TEAM_2, {}, 50)
const VUOTA = { first: null, second: null }

/** Una finestra finta: conta replaceState e pushState, history.length fermo. */
function finestra(hash = '') {
  const w = {
    location: { pathname: '/vgc-overwhelm/', search: '?share=abc', hash },
    history: {
      state: null, length: 3, replace: [], push: [],
      replaceState(s, t, url) { this.replace.push(url) },
      pushState(s, t, url) { this.push.push(url); this.length++ },
    },
  }
  return w
}

describe('creaVoce', () => {
  it('costruisce l\'entry dei due versi come il click sulla cella', () => {
    expect(MATRICE[4][1]).not.toBeNull() // controllo: la cella esiste
    const t1 = creaVoce(4, 1, 't1', TEAM_1, TEAM_2, MATRICE)
    expect(t1).toEqual({
      ri: 4, ci: 1, dir: 't1', atk: TEAM_1[4], def: TEAM_2[1], allMoves: MATRICE[4][1].mosseT1,
      atkTeam: 'team1', atkIndex: 4, defTeam: 'team2', defIndex: 1,
    })
    const t2 = creaVoce(4, 1, 't2', TEAM_1, TEAM_2, MATRICE)
    expect(t2).toEqual({
      ri: 4, ci: 1, dir: 't2', atk: TEAM_2[1], def: TEAM_1[4], allMoves: MATRICE[4][1].mosseT2,
      atkTeam: 'team2', atkIndex: 1, defTeam: 'team1', defIndex: 4,
    })
  })
})

describe('prossimaSelezione (la regola del click)', () => {
  const v = (ri, ci, dir) => creaVoce(ri, ci, dir, TEAM_1, TEAM_2, MATRICE)
  const A = v(0, 1, 't1')
  const B = v(2, 1, 't1')   // stesso difensore (colonna 1) di A
  const C = v(2, 3, 't1')   // altro difensore

  it('la prima, poi la somma sullo stesso difensore, poi la sostituzione', () => {
    const s1 = prossimaSelezione(VUOTA, A)
    expect(s1).toEqual({ first: A, second: null })
    const s2 = prossimaSelezione(s1, B)
    expect(s2).toEqual({ first: A, second: B })
    expect(prossimaSelezione(s2, C)).toEqual({ first: C, second: null })
  })

  it('riclic sulla prima deseleziona tutto, sulla seconda toglie solo lei', () => {
    const s2 = { first: A, second: B }
    expect(prossimaSelezione(s2, v(0, 1, 't1'))).toEqual(VUOTA)
    expect(prossimaSelezione(s2, v(2, 1, 't1'))).toEqual({ first: A, second: null })
  })

  // Verso t2: il difensore è la riga (squadra 1).
  const P = v(1, 0, 't2')

  it('t2: stessa riga, colonna diversa si somma', () => {
    const Q = v(1, 3, 't2')
    expect(prossimaSelezione({ first: P, second: null }, Q)).toEqual({ first: P, second: Q })
  })

  it('t2: stessa colonna, riga diversa sostituisce', () => {
    const R = v(3, 0, 't2')
    expect(prossimaSelezione({ first: P, second: null }, R)).toEqual({ first: R, second: null })
  })

  // S per la regola t1 avrebbe lo stesso difensore di P (colonna 0): conta solo il verso.
  it('t2 poi t1 sostituisce anche se la regola t1 sommerebbe', () => {
    const S = v(3, 0, 't1')
    expect(prossimaSelezione({ first: P, second: null }, S)).toEqual({ first: S, second: null })
  })

  it('stessa cella in verso opposto non è lo stesso difensore: sostituisce', () => {
    const s1 = prossimaSelezione(VUOTA, A)
    const opposta = v(0, 1, 't2')
    expect(prossimaSelezione(s1, opposta)).toEqual({ first: opposta, second: null })
  })
})

describe('indirizzo', () => {
  it('all\'apertura con #c=… il ripristino dà le voci di quella cella, senza meteo', () => {
    const sel = selezioneDaIndirizzo('#c=4.1.t1', TEAM_1, TEAM_2, MATRICE)
    expect(sel).toEqual({ first: creaVoce(4, 1, 't1', TEAM_1, TEAM_2, MATRICE), second: null, vistaPiena: false })
    expect(sel.first.atk.ability).toBe('drought') // il caso che accenderebbe il sole
    // Strutturale: il modulo del ripristino non può toccare lo store, quindi il meteo.
    const src = readFileSync(new URL('../lib/selezioneVoce.js', import.meta.url), 'utf8')
    expect(src).not.toMatch(/useCalcStore|store\/|setWeather/)
  })

  it('cliccare una cella scrive #c= con replaceState e non allunga history.length', () => {
    const w = finestra()
    const sel = prossimaSelezione(VUOTA, creaVoce(4, 1, 't1', TEAM_1, TEAM_2, MATRICE))
    scriviIndirizzo(sel, w)
    expect(w.history.replace).toEqual(['/vgc-overwhelm/?share=abc#c=4.1.t1'])
    expect(w.history.push).toEqual([])
    expect(w.history.length).toBe(3)
  })

  it('deselezionare ripulisce l\'indirizzo', () => {
    const w = finestra('#c=4.1.t1')
    const A = creaVoce(4, 1, 't1', TEAM_1, TEAM_2, MATRICE)
    scriviIndirizzo(prossimaSelezione({ first: A, second: null }, A), w)
    expect(w.history.replace).toEqual(['/vgc-overwhelm/?share=abc'])
  })

  it('due celle sullo stesso difensore scrivono c e c2 (e si rileggono)', () => {
    const w = finestra()
    const v = (ri, ci) => creaVoce(ri, ci, 't1', TEAM_1, TEAM_2, MATRICE)
    const sel = prossimaSelezione(prossimaSelezione(VUOTA, v(0, 1)), v(2, 1))
    scriviIndirizzo(sel, w)
    expect(w.history.replace).toEqual(['/vgc-overwhelm/?share=abc#c=0.1.t1&c2=2.1.t1'])
    expect(selezioneDaIndirizzo('#c=0.1.t1&c2=2.1.t1', TEAM_1, TEAM_2, MATRICE)).toEqual({ ...sel, vistaPiena: false })
  })

  it('#c= su cella null viene ignorato e ripulito', () => {
    expect(MATRICE[0][5]).toBeNull() // controllo: la cella è davvero null
    expect(selezioneDaIndirizzo('#c=0.5.t1', TEAM_1, TEAM_2, MATRICE)).toBeNull()
    const w = finestra('#c=0.5.t1')
    scriviIndirizzo(VUOTA, w)
    expect(w.history.replace).toEqual(['/vgc-overwhelm/?share=abc'])
  })
})

describe('selezioneOrfana', () => {
  const due = [creaVoce(0, 0, 't1', TEAM_1, TEAM_2, MATRICE), creaVoce(1, 0, 't1', TEAM_1, TEAM_2, MATRICE)]
  const vuoti = Array(6).fill({ key: null })

  it('con le squadre piene (o senza selezione) non è orfana', () => {
    expect(selezioneOrfana(due, TEAM_1, TEAM_2)).toBe(false)
    expect(selezioneOrfana(null, vuoti, vuoti)).toBe(false)
  })

  it('basta uno slot scelto svuotato, attaccante o difensore', () => {
    expect(selezioneOrfana(due, vuoti, TEAM_2)).toBe(true)
    expect(selezioneOrfana(due, TEAM_1, vuoti)).toBe(true)
    expect(selezioneOrfana(due, TEAM_1.with(1, { key: null }), TEAM_2)).toBe(true)
    expect(selezioneOrfana(due, TEAM_1.with(5, { key: null }), TEAM_2)).toBe(false)
  })
})
