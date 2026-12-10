// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * src/__tests__/modificatori.test.js
 *
 * La parte pura dei modificatori di squadra (S3, Task 5): come si
 * raggruppano per lato, quali sono attivi, quando il gruppo dell'alleato si
 * apre da solo. Il cablaggio nel componente sta in `controlBar.test.jsx`.
 */

import { describe, it, expect } from 'vitest'
import { GRUPPI_MODIFICATORI, NOME_MODIFICATORE, attiviDelLato, gruppoAperto } from '../lib/modificatori.js'
import en from '../locales/en.json' with { type: 'json' }
import italiano from '../locales/it.json' with { type: 'json' }
import useCalcStore from '../store/useCalcStore.js'
import { buildField } from '../lib/battleState.js'

const chiavi = () => GRUPPI_MODIFICATORI.flatMap(g => g.mods)
const spenti = () => Object.fromEntries(chiavi().map(k => [k, { t1: false, t2: false }]))

describe('gruppi per lato', () => {
  it('quattro gruppi, nell\'ordine Attacca / Difende / Velocità / Alleato', () => {
    expect(GRUPPI_MODIFICATORI.map(g => g.id)).toEqual(['attacca', 'difende', 'velocita', 'alleato'])
  })

  it('i dodici di oggi, ognuno una volta sola', () => {
    expect(chiavi().sort()).toEqual([
      'auroraVeil', 'battery', 'crit', 'flowerGift', 'friendGuard', 'helpingHand',
      'lightScreen', 'powerSpot', 'protect', 'reflect', 'steelySpirit', 'tailwind',
    ])
  })

  it('ogni chiave è un campo dello store con un valore per lato, e toggleModifier la cambia', () => {
    const s = useCalcStore.getState()
    for (const k of chiavi()) {
      expect(s[k], k).toEqual({ t1: false, t2: false })
      s.toggleModifier(k, 't2')
      expect(useCalcStore.getState()[k], k).toEqual({ t1: false, t2: true })
      useCalcStore.getState().toggleModifier(k, 't2')
    }
  })

  // Il lato lo decide buildField: «attacca» si legge dal lato di chi attacca,
  // «difende» dal lato opposto. Si accende la casella di t1 e si guarda quale
  // dei due campi del motore si muove.
  it('«attacca» sono quelli che buildField legge dal lato di chi attacca, «difende» dal lato opposto', () => {
    const lato = (id) => GRUPPI_MODIFICATORI.find(g => g.id === id).mods
    for (const k of lato('attacca')) {
      const campo = { ...spenti(), [k]: { t1: true, t2: false } }
      expect(buildField(campo, 't1')[k], k).toBe(true)
      expect(buildField(campo, 't2')[k], k).toBe(false)
    }
    for (const k of lato('difende')) {
      const campo = { ...spenti(), [k]: { t1: true, t2: false } }
      expect(buildField(campo, 't1')[k], k).toBe(false)
      expect(buildField(campo, 't2')[k], k).toBe(true)
    }
  })

  it('solo il gruppo dell\'alleato è chiuso di partenza', () => {
    expect(GRUPPI_MODIFICATORI.filter(g => g.chiuso).map(g => g.id)).toEqual(['alleato'])
  })
})

describe('attiviDelLato', () => {
  it('nessuno attivo → lista vuota', () => {
    expect(attiviDelLato(spenti(), 't1')).toEqual([])
  })

  it('legge solo il lato chiesto, nell\'ordine dei gruppi', () => {
    const v = { ...spenti(),
      reflect: { t1: true, t2: false },
      helpingHand: { t1: true, t2: false },
      battery: { t1: false, t2: true },
    }
    expect(attiviDelLato(v, 't1')).toEqual(['helpingHand', 'reflect'])
    expect(attiviDelLato(v, 't2')).toEqual(['battery'])
  })
})

describe('gruppoAperto', () => {
  const alleato = GRUPPI_MODIFICATORI.find(g => g.id === 'alleato')
  const attacca = GRUPPI_MODIFICATORI.find(g => g.id === 'attacca')

  it('il gruppo dell\'alleato è chiuso se nessuna delle sue è attiva', () => {
    expect(gruppoAperto(alleato, ['helpingHand', 'reflect'])).toBe(false)
  })

  it('e si apre da solo se una delle sue è attiva', () => {
    expect(gruppoAperto(alleato, ['flowerGift'])).toBe(true)
  })

  it('gli altri gruppi sono sempre aperti', () => {
    expect(gruppoAperto(attacca, [])).toBe(true)
  })
})

describe('testi', () => {
  const leggi = (dizionario, chiave) => chiave.split('.').reduce((o, k) => o?.[k], dizionario)

  it('ogni modificatore ha nome e descrizione di una riga in inglese e in italiano', () => {
    for (const k of chiavi()) {
      for (const [lingua, d] of [['en', en], ['it', italiano]]) {
        expect(leggi(d, NOME_MODIFICATORE[k]), `${lingua} nome ${k}`).toBeTruthy()
        const desc = leggi(d, `modificatori.desc.${k}`)
        expect(desc, `${lingua} desc ${k}`).toBeTruthy()
        expect(desc, `${lingua} desc ${k}`).not.toContain('\n')
      }
    }
  })

  it('ogni gruppo ha un\'etichetta nelle due lingue', () => {
    for (const g of GRUPPI_MODIFICATORI)
      for (const d of [en, italiano]) expect(d.modificatori.gruppo[g.id], g.id).toBeTruthy()
  })
})
