// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * Popup base. SSR, niente DOM: si provano la logica pura della tastiera e il
 * markup. NON coperto: focus effettivo, Esc, Tab, ripristino del focus (stanno
 * negli effetti, che SSR non esegue) — da guardare con `ispettore-ui`.
 */
import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Popup from '../components/editor/Popup.jsx'
import { indiceFrecce, trappolaTab } from '../lib/popupTastiera.js'

describe('indiceFrecce', () => {
  it('giù e su si fermano ai bordi, non girano', () => {
    expect(indiceFrecce('ArrowDown', 2, 3)).toBe(2)
    expect(indiceFrecce('ArrowUp', 0, 3)).toBe(0)
  })
  it('senza voce attiva: giù va alla prima, su all’ultima', () => {
    expect(indiceFrecce('ArrowDown', -1, 3)).toBe(0)
    expect(indiceFrecce('ArrowUp', -1, 3)).toBe(2)
  })
  it('Home e End', () => {
    expect(indiceFrecce('Home', 2, 5)).toBe(0)
    expect(indiceFrecce('End', 0, 5)).toBe(4)
  })
  it('un altro tasto, o nessuna voce: null', () => {
    expect(indiceFrecce('a', 0, 3)).toBeNull()
    expect(indiceFrecce('ArrowDown', 0, 0)).toBeNull()
  })
})

describe('trappolaTab', () => {
  it('dall’ultimo elemento si torna al primo, e con Maiusc dal primo all’ultimo', () => {
    expect(trappolaTab(false, 2, 3)).toBe('primo')
    expect(trappolaTab(true, 0, 3)).toBe('ultimo')
  })
  it('in mezzo lascia fare al browser', () => {
    expect(trappolaTab(false, 0, 3)).toBeNull()
    expect(trappolaTab(true, 2, 3)).toBeNull()
  })
  it('fuori dal popup (indice -1) con Maiusc entra dall’ultimo', () => {
    expect(trappolaTab(true, -1, 3)).toBe('ultimo')
  })
})

describe('Popup', () => {
  it('chiuso non rende niente', () => {
    expect(renderToStaticMarkup(<Popup aperto={false} onChiudi={() => {}} nome="Natura">x</Popup>)).toBe('')
  })
  it('aperto è un dialog con nome e contenuto', () => {
    const html = renderToStaticMarkup(<Popup aperto onChiudi={() => {}} nome="Natura"><b>dentro</b></Popup>)
    expect(html).toMatch(/role="dialog"/)
    expect(html).toMatch(/aria-label="Natura"/)
    expect(html).toContain('<b>dentro</b>')
  })
})
