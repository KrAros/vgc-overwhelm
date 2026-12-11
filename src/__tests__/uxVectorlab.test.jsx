// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * src/__tests__/uxVectorlab.test.jsx
 *
 * Sorveglia le correzioni dell'audit vectorlab (sessione fix/ux-vectorlab).
 * Niente jsdom (come `modals.test.jsx`): si guardano markup e sorgenti.
 * Il focus, Esc e il ritorno del focus si provano nel browser, non qui.
 */

import { describe, it, expect, beforeAll } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { caricaLingua } from '../i18n.js'
import FinestraModale from '../components/FinestraModale.jsx'
import DamageTable from '../components/DamageTable.jsx'

beforeAll(() => caricaLingua('it'))

const sorgenti = (dir) => readdirSync(dir).flatMap(f => {
  const p = join(dir, f)
  return statSync(p).isDirectory() ? (f === '__tests__' ? [] : sorgenti(p)) : p.endsWith('.jsx') ? [p] : []
})
const COMPONENTI = sorgenti(new URL('../components', import.meta.url).pathname)

describe('FinestraModale', () => {
  const html = renderToStaticMarkup(<FinestraModale nome="Libreria team" onChiudi={() => {}}><p>dentro</p></FinestraModale>)

  it('è una finestra vera: role, aria-modal e nome', () => {
    expect(html).toContain('role="dialog"')
    expect(html).toContain('aria-modal="true"')
    expect(html).toContain('aria-label="Libreria team"')
    expect(html).toContain('dentro')
  })

  it('lo sfondo è opaco, senza sfocatura', () => {
    expect(html).not.toContain('backdrop')
  })
})

describe('regole dell\'audit sui sorgenti dei componenti', () => {
  it('nessuna finestra usa backdrop-blur', () => {
    const con = COMPONENTI.filter(p => readFileSync(p, 'utf8').includes('backdrop-blur'))
    expect(con).toEqual([])
  })

  it('nessun testo sotto i 12 px (text-[9px], [10px], [11px])', () => {
    const con = COMPONENTI.filter(p => /text-\[(9|10|11)px\]/.test(readFileSync(p, 'utf8')))
    expect(con).toEqual([])
  })

  it('nessun transition-all (anima proprietà di layout)', () => {
    const con = COMPONENTI.filter(p => readFileSync(p, 'utf8').includes('transition-all'))
    expect(con).toEqual([])
  })

  it('nessun grassetto 700: <b> e <strong> dichiarano il peso', () => {
    const con = COMPONENTI.filter(p => (readFileSync(p, 'utf8').match(/<(b|strong)\b[^>]*>/g) ?? [])
      .some(tag => !/font-(medium|semibold|normal)/.test(tag)))
    expect(con).toEqual([])
  })

  it('misure sulla scala: niente 17, 13 o 9 px, e le azioni con testo dichiarano il corpo', () => {
    const con = COMPONENTI.filter(p => /text-\[(17|13\.3333)px\]|p[ty]-\[(9|13)px\]/.test(readFileSync(p, 'utf8')))
    expect(con).toEqual([])
    const barra = readFileSync(new URL('../components/editor/barraAzioni.js', import.meta.url), 'utf8')
    expect(barra).toMatch(/AZIONE_CON_TESTO = '[^']*text-xs/)
  })

  it('nessuna emoji come icona', () => {
    const con = COMPONENTI.filter(p => /✅|⚠️|❌/.test(readFileSync(p, 'utf8')))
    expect(con).toEqual([])
  })

  it('il CSS rispetta prefers-reduced-motion', () => {
    const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
    expect(css).toContain('prefers-reduced-motion: reduce')
  })
})

describe('matrice con le squadre vuote', () => {
  it('dice cosa fare e offre i due Importa; la tabella resta nascosta', () => {
    const html = renderToStaticMarkup(<DamageTable onCellSelect={() => {}} />)
    expect(html).toContain('Nessuno scontro da mostrare')
    expect(html).toContain('Importa Team 1')
    expect(html).toContain('Importa Team 2')
    expect(html).toMatch(/overflow-x-auto[^"]*hidden/)
  })
})
