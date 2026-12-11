// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * La finestra Libreria team. Non copre i clic (caricare, eliminare): niente jsdom,
 * verificati nel browser.
 */

import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import TeamLibraryModal from '../components/TeamLibraryModal.jsx'

beforeAll(() => caricaLingua('it'))
afterEach(() => vi.unstubAllGlobals())

const salvati = [{ id: '1', name: 'Pioggia', savedAt: '2026-12-11T10:00:00Z', slots: [{ key: 'pikachu' }, null, null, null, null, null] }]
const html = (team, dati = salvati) => {
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(dati), setItem: () => {} })
  return renderToStaticMarkup(<TeamLibraryModal team={team} setTeam={() => {}} onClose={() => {}} />)
}
const carica = (h) => [...h.matchAll(/<button[^>]*class="([^"]*)"[^>]*>(Carica in Team \d)<\/button>/g)]
  .map(m => [m[2], m[1].includes('text-brace')])

describe('Libreria team', () => {
  it('conta i team, mostra i Pokémon col nome e i posti vuoti', () => {
    const h = html('team1')
    expect(h).toContain('1 di 20')
    expect(h).toMatch(/<img[^>]*>.*Pikachu/s)
    expect(h.match(/>—</g)).toHaveLength(5)
  })

  it('è ambra il «Carica» del team da cui è stata aperta, nello stesso ordine', () => {
    expect(carica(html('team1'))).toEqual([['Carica in Team 2', false], ['Carica in Team 1', true]])
    expect(carica(html('team2'))).toEqual([['Carica in Team 2', true], ['Carica in Team 1', false]])
  })

  it('vuota: dice dove salvare', () => {
    const h = html('team1', [])
    expect(h).toContain('0 di 20')
    expect(h).toContain('Usa «Salva»')
  })
})
