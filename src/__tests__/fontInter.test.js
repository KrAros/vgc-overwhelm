/**
 * Il font Inter arriva davvero nella build? (sessione WW, flusso «font Inter»)
 *
 * Il difetto da trovare è quello di E: l'import di `fonts.css` salta, la build
 * passa lo stesso, il CSS esce SENZA @font-face e la pagina cade sul font di
 * sistema. Nessun test guardava `fonts.css`. La funzione sotto è pura (riceve
 * il CSS e un «esiste?»): lo script `npm run font:check` la applica a `dist/`.
 */
import { describe, it, expect } from 'vitest'
import { verificaFont } from '../../scripts/controlla-font.mjs'

const BASE = '/vgc-overwhelm/'
const URL_OK = `${BASE}assets/inter-latin-wght-normal-AbC123.woff2`
const css = (famiglia, url) =>
  `body{margin:0}@font-face{font-family:"${famiglia}";font-weight:100 900;src:url(${url}) format("woff2-variations")}`
const esiste = (...presenti) => (p) => presenti.includes(p)

describe('verificaFont', () => {
  it('passa: una faccia «Inter Variable» con il woff2 al suo posto', () => {
    const r = verificaFont({ css: css('Inter Variable', URL_OK), base: BASE, esiste: esiste(URL_OK) })
    expect(r).toEqual({ facce: 1, mancanti: [] })
  })

  it('CSS senza @font-face: zero facce (il difetto di E)', () => {
    const r = verificaFont({ css: 'body{margin:0}', base: BASE, esiste: esiste(URL_OK) })
    expect(r.facce).toBe(0)
  })

  it('il woff2 citato non esiste: finisce in `mancanti`', () => {
    const r = verificaFont({ css: css('Inter Variable', URL_OK), base: BASE, esiste: esiste() })
    expect(r.mancanti).toEqual([URL_OK])
  })

  it('una `base` sbagliata non passa per il solo nome del file', () => {
    // L'URL è senza base: il file esiste, ma non a quell'indirizzo.
    const senzaBase = '/assets/inter-latin-wght-normal-AbC123.woff2'
    const r = verificaFont({ css: css('Inter Variable', senzaBase), base: BASE, esiste: esiste(URL_OK) })
    expect(r.mancanti).toEqual([senzaBase])
  })

  it('un\'altra famiglia non conta come Inter Variable', () => {
    const r = verificaFont({ css: css('Inter', URL_OK), base: BASE, esiste: esiste(URL_OK) })
    expect(r.facce).toBe(0)
  })
})
