// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/** Chip: SSR. Nome accessibile = «nome: valore», conta come controllo di scelta. */
import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Chip from '../components/editor/Chip.jsx'
import { nomiAccessibili } from './helpers/nomiAccessibili.js'

const html = renderToStaticMarkup(<Chip icona={<i />} valore="Ardita" nome="Natura" />)

describe('Chip', () => {
  it('il nome accessibile dice di cosa è il valore', () => {
    expect(html).toContain('aria-label="Natura: Ardita"')
  })
  it('annuncia un popup chiuso', () => {
    expect(html).toMatch(/aria-haspopup="listbox"/)
    expect(html).toMatch(/aria-expanded="false"/)
  })
  it('il guardiano la conta come scelta e non la trova senza nome', () => {
    const e = nomiAccessibili(html)
    expect(e.totali.scelta).toBe(1)
    expect(e.bottoni).toEqual([])
  })
  it('la freccia sparisce solo dove le tre chips dividono la riga', () => {
    expect(html).toContain('min-[700px]:max-[1023px]:hidden min-[1280px]:hidden')
  })
})
