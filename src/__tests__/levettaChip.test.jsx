// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

// La levetta sta sul chip dell'abilità, non più nel riquadro della descrizione.
import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import '../i18n.js'
import { AbilitySelect } from '../components/editor/SearchSelects.jsx'
import AbilityFlags from '../components/editor/AbilityFlags.jsx'
import { flagLevetta } from '../lib/flagLevetta.js'

const chip = (value, flags = {}) => renderToStaticMarkup(
  <AbilitySelect value={value} abilities={[value]} onChange={() => {}} flags={flags} onFlagChange={() => {}} />,
)

describe('levetta sul chip', () => {
  it.each([
    ['flash-fire', 'flashFireActive'], ['eelevate', 'eelevateKOActive'],
    ['intimidate', 'intimidateActive'], ['protean', 'interruttore'],
    ['plus', 'interruttore'], ['sap-sipper', 'assorbimentoAttivo'],
  ])('%s → %s', (a, f) => expect(flagLevetta(a)).toBe(f))

  it.each(['blaze', 'multiscale', 'supreme-overlord', 'defiant', 'levitate'])(
    '%s non ha levetta', (a) => expect(flagLevetta(a)).toBeNull())

  it('il chip la mostra, con stato e nome accessibile', () => {
    const off = chip('flash-fire')
    expect(off).toMatch(/role="switch"[^>]*aria-checked="false"/)
    expect(chip('flash-fire', { flashFireActive: true })).toMatch(/aria-checked="true"/)
  })

  it('senza levetta il chip non ha switch', () => {
    expect(chip('levitate')).not.toMatch(/role="switch"/)
  })

  it('sotto il chip resta solo il contatore di Supreme Overlord: sei pulsanti', () => {
    const html = renderToStaticMarkup(
      <AbilityFlags ability="supreme-overlord" flags={{ supremeOverlordKOs: 3 }} onFlagChange={() => {}} />)
    expect(html.match(/<button/g)).toHaveLength(6)
  })

  it.each(['flash-fire', 'drought', 'intimidate'])('%s: niente riquadro', (a) => {
    expect(renderToStaticMarkup(
      <AbilityFlags ability={a} flags={{}} onFlagChange={() => {}} />)).toBe('')
  })
})
