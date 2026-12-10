// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * src/__tests__/azioniAlPosto.test.jsx — S3, Task 6: ogni azione dove agisce.
 *
 *   · «Solo KO» sta nella legenda della matrice (che filtra), non nella barra;
 *   · Libreria e Condividi stanno nell'intestazione (desktop) e sopra gli
 *     editor (telefono), una coppia per larghezza;
 *   · Importa / Esporta / Cancella stanno nell'intestazione dell'editor di
 *     OGNI team, col nome del team nel nome accessibile;
 *   · la conferma di Cancella nomina squadra e Pokémon persi;
 *   · i due modali restano caricati al clic (lazy, sessione E/LL).
 *
 * ─── LO STORE IN SSR ───────────────────────────────────────────────────────
 * In SSR zustand legge `getInitialState()`, non lo stato corrente: un
 * `setState` non arriva al markup. Per far muovere i controlli (Solo KO
 * premuto, richiamo «Importa» dalla matrice vuota) qui si scrive su quello
 * stato iniziale e lo si ripristina dopo ogni test.
 *
 * Non copre: i clic (toggle, copia, svuota, import), che richiedono un DOM:
 * verificati nel browser (task-6-report.md).
 */

import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { caricaLingua } from '../i18n.js'
import useCalcStore from '../store/useCalcStore'
import ControlBar from '../components/ControlBar.jsx'
import DamageTable from '../components/DamageTable.jsx'
import Header from '../components/Header.jsx'
import TeamEditor from '../components/TeamEditor.jsx'
import ConfermaSvuota from '../components/ConfermaSvuota.jsx'
import App from '../App.jsx'

beforeAll(() => caricaLingua('it'))

const iniziale = useCalcStore.getInitialState()
const copia = { ...iniziale }
afterEach(() => Object.assign(iniziale, copia))

const bottoni = (h) => [...h.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map(m => {
  const attr = (n) => m[1].match(new RegExp(` ${n}="([^"]*)"`))?.[1]
  return { ariaLabel: attr('aria-label'), pressed: attr('aria-pressed'), testo: m[2].replace(/<[^>]+>/g, '').trim() }
})
const nome = (b) => b.ariaLabel || b.testo

describe('Solo KO nella legenda della matrice', () => {
  it('la barra dei modificatori non ha più Solo KO, Libreria, Condividi, Importa, Esporta, Cancella', () => {
    const nomi = bottoni(renderToStaticMarkup(<ControlBar />)).map(nome)
    for (const n of ['Solo KO', 'Libreria team', 'Condividi']) expect(nomi).not.toContain(n)
    expect(nomi.filter(n => /^(Importa|Esporta|Cancella)/.test(n))).toEqual([])
  })

  // S4 Task 4: la legenda è una sola, in riga dentro la card della matrice.
  it('la matrice ha Solo KO nella sua legenda, spento', () => {
    const ko = bottoni(renderToStaticMarkup(<DamageTable onCellSelect={() => {}} />)).filter(b => nome(b) === 'Solo KO')
    expect(ko.map(b => b.pressed)).toEqual(['false'])
  })

  it('legge showKoOnly: con il filtro acceso è premuto', () => {
    iniziale.showKoOnly = true
    const ko = bottoni(renderToStaticMarkup(<DamageTable onCellSelect={() => {}} />)).filter(b => nome(b) === 'Solo KO')
    expect(ko.map(b => b.pressed)).toEqual(['true'])
  })
})

describe('Libreria e Condividi', () => {
  it('nell\'intestazione, nascosti sotto i 721 px', () => {
    const h = renderToStaticMarkup(<Header />)
    const i = h.indexOf('max-[721px]:hidden')
    expect(i).toBeGreaterThan(-1)
    const nomi = bottoni(h.slice(i)).map(nome)
    expect(nomi).toContain('Libreria team')
    expect(nomi).toContain('Condividi')
  })

  it('la pillola «Damage Calc» sta nel flusso dell\'intestazione, visibile a ogni larghezza (mockup A-v2)', () => {
    const nav = renderToStaticMarkup(<Header />).match(/<nav([^>]*)>(.*?)<\/nav>/s)
    expect(nav[2]).toContain('Damage Calc')
    expect(nav[1]).not.toMatch(/\babsolute\b|\bhidden\b/)
  })

  it('sotto i 721 px l\'intestazione nasconde reg e GitHub (come il mockup), la reg scende sopra gli editor', () => {
    const h = renderToStaticMarkup(<Header />)
    const classeDi = (re) => h.match(re)?.[1] ?? ''
    expect(classeDi(/<select[^>]*aria-label="Set dalla reg"[^>]*class="([^"]*)"/)).toContain('max-[721px]:hidden')
    expect(classeDi(/<a[^>]*class="([^"]*)"[^>]*aria-label="Repository GitHub"/)).toContain('max-[721px]:hidden')
    const app = renderToStaticMarkup(<App />)
    const fetta = app.slice(app.indexOf('Modificatori di squadra'), app.indexOf('id="team-editor-team1"'))
    expect(fetta).toContain('aria-label="Set dalla reg"')
  })

  it('sopra gli editor sul telefono: dopo i modificatori, prima del Team 1', () => {
    const h = renderToStaticMarkup(<App />)
    const mod = h.indexOf('Modificatori di squadra')
    const ed = h.indexOf('id="team-editor-team1"')
    const fetta = h.slice(mod, ed)
    expect(fetta).toContain('min-[721px]:hidden')
    const nomi = bottoni(fetta).map(nome)
    expect(nomi).toContain('Libreria team')
    expect(nomi).toContain('Condividi')
  })
})

describe('Importa, Esporta, Cancella nell\'editor di ogni team', () => {
  for (const [team, n, altro] of [['team1', 1, 2], ['team2', 2, 1]]) {
    it(`Team ${n}: titolo e tre azioni col proprio nome, nessuna dell'altro team`, () => {
      const h = renderToStaticMarkup(<TeamEditor team={team} />)
      expect(h).toMatch(new RegExp(`<h3[^>]*>Editor Team ${n}</h3>`))
      const b = bottoni(h)
      for (const [azione, visibile] of [['Importa', 'Importa'], ['Esporta', 'Esporta'], ['Cancella', 'Cancella']]) {
        const trovati = b.filter(x => x.ariaLabel === `${azione} Team ${n}`)
        expect(trovati, `${azione} Team ${n}`).toHaveLength(1)
        // il nome accessibile contiene il testo visibile (controllo vocale)
        expect(trovati[0].testo).toBe(visibile)
      }
      expect(b.filter(x => x.ariaLabel?.endsWith(`Team ${altro}`))).toEqual([])
      // l'import parte chiuso
      expect(h).not.toContain('<textarea')
    })
  }

  it('in pagina le sei azioni hanno nomi tutti diversi', () => {
    const nomi = bottoni(renderToStaticMarkup(<App />)).map(b => b.ariaLabel)
      .filter(n => /^(Importa|Esporta|Cancella) Team [12]$/.test(n ?? ''))
    expect(nomi).toHaveLength(6)
    expect(new Set(nomi).size).toBe(6)
  })

  it('il richiamo «Importa» della matrice vuota apre l\'import dell\'editor giusto', () => {
    iniziale.richiestaImport = { mode: 'import2', ts: 1 }
    const t2 = renderToStaticMarkup(<TeamEditor team="team2" />)
    const t1 = renderToStaticMarkup(<TeamEditor team="team1" />)
    expect(t2).toContain('<textarea')
    expect(t2).toMatch(/aria-expanded="true"[^>]*aria-label="Importa Team 2"|aria-label="Importa Team 2"[^>]*aria-expanded="true"/)
    expect(t1).not.toContain('<textarea')
  })
})

describe('Cancella chiede conferma', () => {
  it('la conferma nomina il team e quanti Pokémon si perdono', () => {
    const h = renderToStaticMarkup(<ConfermaSvuota num={2} quanti={4} onAnnulla={() => {}} onConferma={() => {}} />)
    expect(h).toContain('Svuotare il Team 2?')
    expect(h).toContain('Perdi 4 Pokémon')
    expect(h).toContain('Svuota Team 2')
  })
})

describe('i modali restano caricati al clic', () => {
  const sorgenti = (dir) => readdirSync(dir).flatMap(f => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? sorgenti(p) : /\.jsx?$/.test(f) ? [[p, readFileSync(p, 'utf8')]] : []
  })
  const tutti = sorgenti(new URL('..', import.meta.url).pathname).filter(([p]) => !p.includes('__tests__'))

  for (const modale of ['ConfermaSvuota', 'TeamLibraryModal']) {
    it(`${modale}: solo import() dinamici, nessun import statico`, () => {
      const dinamici = tutti.filter(([, s]) => new RegExp(`lazy\\(\\(\\) => import\\('[./]+(components/)?${modale}\\.jsx'\\)\\)`).test(s))
      const statici = tutti.filter(([, s]) => new RegExp(`^import .* from '[^']*${modale}(\\.jsx)?'`, 'm').test(s))
      expect(dinamici.length).toBeGreaterThan(0)
      expect(statici.map(([p]) => p)).toEqual([])
    })
  }
})
