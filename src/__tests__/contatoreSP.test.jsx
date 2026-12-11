// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import '../i18n.js'
import { statoContatoreSP } from '../lib/contatoreSP.js'
import StatRow from '../components/editor/StatRow.jsx'

describe('contatore SP', () => {
  it.each([[66, 'pieno'], [67, 'sopra'], [-2, 'sotto'], [0, 'sotto'], [65, 'sotto']])(
    '%i → %s', (n, s) => expect(statoContatoreSP(n)).toBe(s))
})

describe('boost nella riga statistica', () => {
  const riga = (boostVal) => renderToStaticMarkup(
    <StatRow statIdx={1} base={100} sp={0} level={50} nature={null} boostVal={boostVal}
      onSpChange={() => {}} onBoostChange={() => {}} slot={{}} />)
  it('a 0 la voce selezionata dice «—»', () => {
    expect(riga(0)).toMatch(/<option[^>]*value="0" selected="">—<\/option>/)
  })
  it('fuori da 0 mostra il numero', () => {
    expect(riga(2)).toMatch(/<option[^>]*value="2" selected="">\+2<\/option>/)
  })
})
