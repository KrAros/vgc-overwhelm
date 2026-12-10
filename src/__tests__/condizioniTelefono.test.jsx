// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * src/__tests__/condizioniTelefono.test.jsx
 *
 * Rework S3, Task 7: sotto i 721 px le condizioni (Distortozona, avversari in
 * campo, campo, meteo) diventano UNA riga di riassunto che apre un foglio dal
 * basso; da 721 px restano i chip di sempre.
 *
 * ─── COSA SORVEGLIA ────────────────────────────────────────────────────────
 *
 *   · il riassunto dice opzioni, avversari, campo e meteo, nelle due lingue;
 *   · la riga è un pulsante alto 44 px con aria-expanded / aria-haspopup;
 *   · il foglio chiuso non è nel markup; aperto è un dialog modale con nome;
 *   · le scelte del foglio sono ESATTAMENTE quelle di TopBar prima di S3
 *     (`OGGI`, lette da TopBar.jsx a cb00d3f: i due rami avevano le stesse) e
 *     quelle dei chip desktop, nello stesso ordine;
 *   · i valori attivi del foglio sono quelli che riceve.
 *
 * Non copre (serve un DOM, vedi `modals.test.jsx` per il perché non c'è jsdom):
 * il clic sui chip, Esc, il velo, la trappola e il ritorno del focus. Verificati
 * nel browser, vedi il report del Task 7.
 */

import { describe, it, expect, beforeAll } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import i18n, { caricaLingua } from '../i18n.js'
import TopBar from '../components/TopBar.jsx'
import FoglioCondizioni from '../components/FoglioCondizioni.jsx'
import { vociRiassunto, radioDopoTasto, foglioSulTelefono } from '../lib/condizioni.js'

beforeAll(() => caricaLingua('it'))

// Le tredici scelte di TopBar prima di S3, in italiano e nell'ordine del markup.
// Telefono: «TR», «Nemici 2/1», due <select> con Nessuno + quattro; desktop: gli
// stessi tredici come pulsanti. Il foglio deve offrirne esattamente tante.
const OGGI = [
  'Distortozona',                                         // opzioni
  '2', '1',                                               // avversari in campo
  'Nessuno', 'Erboso', 'Elettrico', 'Nebbioso', 'Psichico', // campo
  'Nessuno', 'Sole', 'Pioggia', 'Sabbia', 'Neve',         // meteo
]

const bottoni = (h) => [...h.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map(m => {
  const attr = (n) => m[1].match(new RegExp(` ${n}="([^"]*)"`))?.[1]
  return {
    attr: m[1],
    role: attr('role'),
    pressed: attr('aria-pressed'),
    checked: attr('aria-checked'),
    tabindex: attr('tabindex'),
    classe: attr('class') ?? '',
    testo: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  }
})

const INIZIALE = { trickRoom: false, doubleTarget: true, terrain: null, weather: null }
const nulla = () => {}
const AZIONI = { toggleTrickRoom: nulla, toggleDoubleTarget: nulla, setTerrain: nulla, setWeather: nulla }
const foglio = (valori = INIZIALE) =>
  renderToStaticMarkup(<FoglioCondizioni valori={valori} azioni={AZIONI} onChiudi={nulla} />)

describe('il riassunto delle condizioni (funzione pura)', () => {
  // Decisione di Simone (fix round 2): si nomina solo ciò che è attivo. Gli avversari ci sono
  // sempre, anche al valore di partenza (2): cambiano i numeri, quindi la riga li dice.
  it('a stato iniziale: solo gli avversari, niente «nessun campo» né «nessun meteo»', () => {
    expect(vociRiassunto(INIZIALE, i18n.t)).toEqual(['2 avversari'])
  })

  it('un campo senza meteo: si nomina il campo, il meteo spento tace', () => {
    expect(vociRiassunto({ ...INIZIALE, terrain: 'grassy' }, i18n.t)).toEqual(['2 avversari', 'Erboso'])
    expect(vociRiassunto({ ...INIZIALE, weather: 'rain' }, i18n.t)).toEqual(['2 avversari', 'Pioggia'])
  })

  it('con tutto acceso nomina ogni condizione, al singolare con un avversario', () => {
    const tutto = { trickRoom: true, doubleTarget: false, terrain: 'misty', weather: 'rain' }
    expect(vociRiassunto(tutto, i18n.t)).toEqual(['Distortozona', '1 avversario', 'Nebbioso', 'Pioggia'])
  })

  it('in inglese', async () => {
    await caricaLingua('en')
    try {
      expect(vociRiassunto(INIZIALE, i18n.t)).toEqual(['2 opponents'])
      const tutto = { trickRoom: true, doubleTarget: false, terrain: 'grassy', weather: 'sun' }
      expect(vociRiassunto(tutto, i18n.t)).toEqual(['Trick Room', '1 opponent', 'Grassy', 'Sun'])
    } finally {
      await caricaLingua('it')
    }
  })
})

describe('TopBar: su ≤720 px una riga, da 721 px i chip', () => {
  // Reso dentro i test: alla raccolta del file l'italiano non è ancora caricato.
  let html, tutti, riga
  beforeAll(() => {
    html = renderToStaticMarkup(<TopBar />)
    tutti = bottoni(html)
    riga = tutti.find(b => b.attr.includes('aria-haspopup="dialog"'))
  })

  it('una riga riassume opzioni, avversari, campo, meteo', () => {
    expect(riga, 'la riga del telefono').toBeDefined()
    expect(riga.testo).toBe('Condizioni · 2 avversari ▾')
  })

  it('il nome accessibile della riga è il riassunto, senza la freccia decorativa', () => {
    const interno = html.match(/aria-haspopup="dialog"[^>]*>(.*?)<\/button>/s)[1]
    const nome = interno.replace(/<span aria-hidden="true"[^>]*>.*?<\/span>/g, '')
      .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    expect(nome).toBe('Condizioni · 2 avversari')
  })

  it('il desktop dice «Avversari in campo», come il foglio: niente più «Nemici»', () => {
    expect(html).toContain('>Avversari in campo</span>')
    expect(html).toContain('aria-label="Avversari in campo"')
    expect(html).not.toContain('Nemici')
  })

  it('la riga è un pulsante da 44 px, solo sotto i 721 px, che dichiara il foglio', () => {
    expect(riga.attr).toContain('aria-expanded="false"')
    expect(riga.classe).toContain('min-h-11')
    expect(riga.classe).toContain('min-[721px]:hidden')
  })

  it('il foglio chiuso non è nel markup, e le vecchie tendine non ci sono più', () => {
    expect(html).not.toContain('role="dialog"')
    expect(html).not.toContain('<select')
  })

  it('i chip desktop restano: le stesse tredici scelte, con aria-pressed, solo da 721 px', () => {
    const desktop = tutti.filter(b => b !== riga)
    expect(desktop.map(b => b.testo)).toEqual(OGGI)
    expect(desktop.every(b => b.pressed === 'true' || b.pressed === 'false')).toBe(true)
    expect(html).toContain('class="relative hidden min-[721px]:block"')
  })
})

describe('il foglio aperto', () => {
  it('è un dialog modale con nome, e il titolo «Condizioni»', () => {
    const h = foglio()
    // Il nome viene dal titolo visibile (aria-labelledby), non da una seconda copia della stringa.
    const id = h.match(/role="dialog" aria-modal="true" aria-labelledby="([^"]+)"/)?.[1]
    expect(id, 'il dialog punta a un titolo').toBeDefined()
    expect(h).toContain(`<h2 id="${id}"`)
    expect(h).toMatch(new RegExp(`<h2 id="${id}"[^>]*>Condizioni</h2>`))
    expect(h).not.toContain('aria-label="Condizioni"')
  })

  it('offre ESATTAMENTE le scelte di TopBar, più «Applica» in fondo', () => {
    expect(bottoni(foglio()).map(b => b.testo)).toEqual([...OGGI, 'Applica'])
  })

  it('i quattro gruppi hanno l’etichetta; le scelte esclusive sono radiogroup', () => {
    const h = foglio()
    for (const g of ['Opzioni', 'Avversari in campo', 'Campo', 'Meteo']) expect(h).toContain(`>${g}</`)
    expect(h.match(/role="radiogroup"/g)).toHaveLength(3)
    const b = bottoni(h)
    expect(b[0].pressed, 'Distortozona è un interruttore').toBe('false')
    expect(b.slice(1, 13).every(x => x.role === 'radio')).toBe(true)
  })

  it('ogni chip e «Applica» sono alti 44 px', () => {
    const b = bottoni(foglio())
    expect(b, 'senza bottoni «every» sarebbe vero a vuoto').toHaveLength(14)
    expect(b.filter(x => !x.classe.includes('min-h-11')).map(x => x.testo)).toEqual([])
  })

  it('a stato iniziale: attivi 2, Nessuno, Nessuno; solo loro nel giro del Tab', () => {
    const b = bottoni(foglio()).slice(1, 13)
    expect(b.filter(x => x.checked === 'true').map(x => x.testo)).toEqual(['2', 'Nessuno', 'Nessuno'])
    expect(b.filter(x => x.tabindex === '0').map(x => x.testo)).toEqual(['2', 'Nessuno', 'Nessuno'])
  })

  it('mostra attivi i valori che riceve', () => {
    const b = bottoni(foglio({ trickRoom: true, doubleTarget: false, terrain: 'misty', weather: 'rain' }))
    expect(b[0].pressed).toBe('true')
    expect(b.slice(1, 13).filter(x => x.checked === 'true').map(x => x.testo)).toEqual(['1', 'Nebbioso', 'Pioggia'])
  })
})

describe('le frecce nel radiogroup (funzione pura)', () => {
  it('avanti e indietro a giro, Home e End, gli altri tasti no', () => {
    expect(radioDopoTasto('ArrowRight', 0, 5)).toBe(1)
    expect(radioDopoTasto('ArrowDown', 4, 5)).toBe(0)
    expect(radioDopoTasto('ArrowLeft', 0, 5)).toBe(4)
    expect(radioDopoTasto('ArrowUp', 3, 5)).toBe(2)
    expect(radioDopoTasto('Home', 3, 5)).toBe(0)
    expect(radioDopoTasto('End', 1, 5)).toBe(4)
    expect(radioDopoTasto('Enter', 1, 5)).toBeNull()
  })
})

describe('il foglio esiste solo sul telefono (funzione pura)', () => {
  it('fino a 720 px resta aperto, da 721 si chiude', () => {
    expect(foglioSulTelefono(360)).toBe(true)
    expect(foglioSulTelefono(720)).toBe(true)
    expect(foglioSulTelefono(721)).toBe(false)
    expect(foglioSulTelefono(1280)).toBe(false)
  })
})
