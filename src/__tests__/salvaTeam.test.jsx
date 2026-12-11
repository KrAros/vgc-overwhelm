// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * «Salva team» nell'intestazione dell'editor e testi della finestra Set personali.
 * Non copre i clic (aprire il campo, Invio, Esc): niente jsdom, verificati nel browser.
 */

import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import useCalcStore from '../store/useCalcStore'
import { loadSavedTeams, salvaSquadra } from '../lib/libreriaTeam.js'
import AzioniTeam from '../components/editor/AzioniTeam.jsx'
import { CustomSetModal } from '../components/editor/CustomSetModal.jsx'

beforeAll(() => caricaLingua('it'))

const dati = new Map()
beforeEach(() => {
  dati.clear()
  vi.stubGlobal('localStorage', { getItem: k => dati.get(k) ?? null, setItem: (k, v) => dati.set(k, String(v)) })
})

const iniziale = useCalcStore.getInitialState()
const copia = { ...iniziale }
afterEach(() => { Object.assign(iniziale, copia); vi.unstubAllGlobals() })

const slots = [{ key: 'pikachu' }, null, null, null, null, null]

describe('salvaSquadra: la Libreria team, da editor e finestra', () => {
  it('aggiunge in coda, con nome senza spazi, sotto la chiave di sempre', () => {
    salvaSquadra(slots, 'Prima')
    const { squadre } = salvaSquadra(slots, '  Pioggia  ')
    expect(squadre.map(s => s.name)).toEqual(['Prima', 'Pioggia'])
    expect(JSON.parse(dati.get('sixth_ember_saved_teams'))).toEqual(squadre)
    expect(loadSavedTeams()[1].slots).toEqual(slots)
  })

  it.each([
    ['   ', 'ui.team_library_name_empty'],
    ['x'.repeat(41), 'ui.team_library_name_too_long'],
  ])('rifiuta il nome %j senza scrivere', (nome, errore) => {
    expect(salvaSquadra(slots, nome)).toEqual({ errore })
    expect(dati.size).toBe(0)
  })

  it('al limite di 20 non scrive il ventunesimo', () => {
    for (let i = 0; i < 20; i++) salvaSquadra(slots, `S${i}`)
    expect(salvaSquadra(slots, 'Di troppo')).toEqual({ errore: 'ui.team_library_limit' })
    expect(loadSavedTeams()).toHaveLength(20)
  })
})

describe('«Salva team» nell\'intestazione dell\'editor', () => {
  const bottoni = () => [...renderToStaticMarkup(<AzioniTeam team="team1" />).matchAll(/<button([^>]*)>(.*?)<\/button>/gs)]
    .map(m => ({ attr: m[1], testo: m[2].replace(/<[^>]+>/g, '').trim() }))

  it('ordine: Libreria, Importa, Esporta, Salva, Svuota', () => {
    expect(bottoni().map(b => b.testo)).toEqual(['Libreria', 'Importa', 'Esporta', 'Salva', 'Svuota'])
  })

  it('spento col team vuoto, acceso con un Pokémon, chiuso in partenza', () => {
    const salva = () => bottoni().find(b => b.testo === 'Salva').attr
    expect(salva()).toContain('disabled=""')
    expect(salva()).toContain('aria-expanded="false"')
    iniziale.team1 = slots
    expect(salva()).not.toContain('disabled=""')
  })
})

describe('finestra Set personali', () => {
  const html = () => renderToStaticMarkup(<CustomSetModal slug="pikachu" currentSlot={slots[0]} onClose={() => {}} onChanged={() => {}} />)

  it('vuota dice «Nessun set salvato», il bottone «Salva set», niente ⚙', () => {
    const h = html()
    expect(h).toContain('Nessun set salvato')
    expect(h).not.toContain('Nessun team salvato')
    expect(h).toMatch(/<button[^>]*bg-brace\/15[^>]*>Salva set<\/button>/)
    // Come il pannello «Salva» del team: Annulla e poi l'azione, sotto il campo.
    expect(h).toMatch(/<input[^>]*w-full[\s\S]*>Annulla<\/button><button[^>]*>Salva set<\/button>/)
    expect(h).not.toContain('⚙')
  })
})
