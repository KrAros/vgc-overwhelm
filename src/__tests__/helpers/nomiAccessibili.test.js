// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * Il contatore dei controlli di scelta deve muoversi: con una tendina, con un
 * popup, e deve segnalare un popup senza nome. Prova che i guardiani
 * `totali.scelta` non siano ciechi (sessione 0b del pannello slot).
 */
import { describe, it, expect } from 'vitest'
import { nomiAccessibili } from './nomiAccessibili.js'

const tendina = '<select aria-label="Natura"><option>a</option></select>'
const popup = '<button type="button" aria-haspopup="listbox" aria-label="Natura">Ardita</button>'
const popupMuto = '<button type="button" aria-haspopup="listbox"> </button>'

describe('nomiAccessibili — controlli di scelta', () => {
  it('una tendina conta come scelta e non come popup', () => {
    const { totali } = nomiAccessibili(tendina)
    expect([totali.tendine, totali.popup, totali.scelta]).toEqual([1, 0, 1])
  })

  it('un popup conta come scelta e non come tendina', () => {
    const { totali } = nomiAccessibili(popup)
    expect([totali.tendine, totali.popup, totali.scelta]).toEqual([0, 1, 1])
  })

  it('migrare una tendina a un popup lascia il totale invariato', () => {
    expect(nomiAccessibili(popup).totali.scelta).toBe(nomiAccessibili(tendina).totali.scelta)
  })

  it('un popup senza nome finisce fra i bottoni senza nome', () => {
    expect(nomiAccessibili(popupMuto).bottoni).toHaveLength(1)
    expect(nomiAccessibili(popup).bottoni).toEqual([])
  })

  it('un <button> qualunque non conta come scelta', () => {
    expect(nomiAccessibili('<button>Salva</button>').totali.scelta).toBe(0)
  })
})
