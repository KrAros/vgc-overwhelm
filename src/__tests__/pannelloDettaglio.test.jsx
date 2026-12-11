// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

// Il dettaglio a tre modi, provato sulle funzioni pure: i test girano in node,
// senza DOM. history e finestra sono finti e passati come argomento.
import { describe, it, expect, beforeAll } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import { emptyPokemon } from '../store/useCalcStore.js'
import PannelloDettaglio from '../components/PannelloDettaglio.jsx'
import it_ from '../locales/it.json' with { type: 'json' }
import { modoDettaglio, latoPannello, apriVistaPiena, chiudiVistaPiena, vistaPienaInStato, escChiudeLaterale, chiedeVistaPiena, lasciaVistaPiena } from '../lib/dettaglio'
import { selezioneDaIndirizzo, scriviIndirizzo } from '../lib/selezioneVoce'

// Cronologia finta: voci + indice. pushState tronca le voci in avanti come il browser;
// back() oltre la prima voce vuol dire «uscito dal sito».
function finestraFinta(url) {
  const voci = [{ state: null, url }]
  let i = 0
  const ascolti = []
  const win = {
    uscito: false,
    get indice() { return i },
    get voci() { return voci.length },
    get url() { return voci[i].url },
    get location() {
      const u = new URL(voci[i].url, 'http://x')
      return { pathname: u.pathname, search: u.search, hash: u.hash }
    },
    history: {
      get state() { return voci[i].state },
      pushState(state, _t, u) { voci.splice(i + 1); voci.push({ state, url: u }); i++ },
      replaceState(state, _t, u) { voci[i] = { state, url: u } },
      back() { if (i === 0) { win.uscito = true; return } i--; ascolti.forEach(f => f()) },
    },
    onPopstate(f) { ascolti.push(f) },
  }
  return win
}

const A = { ri: 0, ci: 1, dir: 't1' }
const B = { ri: 2, ci: 1, dir: 't1' }

describe('modoDettaglio: i confini 721 e 1181 esatti', () => {
  it.each([
    [360, 'schermo-intero'], [720, 'schermo-intero'],
    [721, 'laterale'], [900, 'laterale'], [1180, 'laterale'],
    [1181, 'colonna'], [1920, 'colonna'],
  ])('%i px → %s', (w, modo) => expect(modoDettaglio(w)).toBe(modo))
})

describe('pannello laterale: si apre dal lato opposto alla cella', () => {
  it.each([[0, 'destra'], [1, 'destra'], [2, 'destra'], [3, 'sinistra'], [4, 'sinistra'], [5, 'sinistra']])(
    'colonna %i → %s', (ci, lato) => expect(latoPannello(ci)).toBe(lato))
})

describe('pannello laterale non modale: quando Esc lo chiude', () => {
  // Elementi finti: `dentro` dice se sta nel pannello, `griglia` se sta nella matrice.
  const el = (dentro, griglia) => ({ dentro, closest: (sel) => (sel === '[role="grid"]' && griglia ? {} : null) })
  const pannello = { contains: (e) => !!e?.dentro }
  it('focus nel pannello → chiude', () => expect(escChiudeLaterale(el(true, false), pannello)).toBe(true))
  it('focus su una cella della matrice → chiude', () => expect(escChiudeLaterale(el(false, true), pannello)).toBe(true))
  it('focus altrove (editor, conferma di eliminazione) → non chiude: quell\'Esc è suo', () =>
    expect(escChiudeLaterale(el(false, false), pannello)).toBe(false))
  it('senza bersaglio (body) → non chiude', () => expect(escChiudeLaterale(null, pannello)).toBe(false))
})

describe('vista piena su telefono e tasto Indietro', () => {
  it('aprire aggiunge UNA voce con v=1; Indietro la chiude e torna a #c= senza v', () => {
    const win = finestraFinta('/vgc-overwhelm/#c=0.1.t1')
    let piena = true // aperta; solo il popstate di Indietro può chiuderla
    win.onPopstate(() => { piena = vistaPienaInStato(win.history.state) })

    apriVistaPiena([A], win)
    expect(win.url).toBe('/vgc-overwhelm/#c=0.1.t1&v=1')
    expect(win.voci).toBe(2)

    win.history.back()
    expect(piena).toBe(false)
    expect(win.url).toBe('/vgc-overwhelm/#c=0.1.t1')
    expect(win.indice).toBe(0)
    expect(win.uscito).toBe(false)
  })

  it('«‹ Matrice» passa da Indietro: stessa voce, la cronologia non cresce a ogni apertura', () => {
    const win = finestraFinta('/vgc-overwhelm/?x=1#c=0.1.t1&c2=2.1.t1')
    for (let k = 0; k < 3; k++) {
      apriVistaPiena([A, B], win)
      expect(win.url).toBe('/vgc-overwhelm/?x=1#c=0.1.t1&c2=2.1.t1&v=1')
      expect(chiudiVistaPiena(win)).toBe(false) // ha usato back(): chiude il popstate
      expect(win.indice).toBe(0)
    }
    expect(win.voci).toBe(2)
    expect(win.uscito).toBe(false)
  })

  it('senza la voce nostra non torna indietro: chiude e basta (mai fuori dal sito)', () => {
    const win = finestraFinta('/vgc-overwhelm/#c=0.1.t1')
    expect(chiudiVistaPiena(win)).toBe(true)
    expect(win.uscito).toBe(false)
    expect(win.url).toBe('/vgc-overwhelm/#c=0.1.t1')
  })

  it('aprendo con v=1: si legge prima della riscrittura, e Indietro porta alla matrice, non fuori', () => {
    const matrice = [[{}, {}], [{}, {}], [{}, {}]]
    const team = [{ key: 'a' }, { key: 'b' }, { key: 'c' }]
    const win = finestraFinta('/vgc-overwhelm/#c=0.1.t1&v=1')

    // 1) DamageTable legge l'indirizzo alla prima valutazione
    const sel = selezioneDaIndirizzo(win.location.hash, team, team, matrice)
    expect(sel.vistaPiena).toBe(true)
    // 2) il suo effetto riscrive l'indirizzo senza v
    scriviIndirizzo(sel, win)
    expect(win.url).toBe('/vgc-overwhelm/#c=0.1.t1')
    // 3) il dettaglio apre la vista piena: la voce con v=1 sta SOPRA la matrice
    apriVistaPiena([sel.first], win)
    expect(win.url).toBe('/vgc-overwhelm/#c=0.1.t1&v=1')

    win.history.back()
    expect(win.url).toBe('/vgc-overwhelm/#c=0.1.t1')
    expect(win.uscito).toBe(false)
  })

  it('senza v=1 nell\'indirizzo la vista piena non si chiede', () => {
    const matrice = [[{}, {}]]
    const team = [{ key: 'a' }, { key: 'b' }]
    expect(selezioneDaIndirizzo('#c=0.1.t1', team, team, matrice).vistaPiena).toBe(false)
  })
})

describe('fix round 2: v=1 vale una volta, la rotazione non lascia voci marcate', () => {
  it('I1: v=1 chiede la vista piena solo se all\'apertura si è su telefono', () => {
    expect(chiedeVistaPiena(true, 375)).toBe(true)
    expect(chiedeVistaPiena(true, 1920)).toBe(false) // link a 1920 e poi finestra stretta: non si riapre
    expect(chiedeVistaPiena(true, 900)).toBe(false)
    expect(chiedeVistaPiena(false, 375)).toBe(false)
    expect(chiedeVistaPiena(undefined, 375)).toBe(false)
  })

  it('I2: uscendo dal telefono con la vista piena aperta, la voce perde v=1 e il marcatore', () => {
    const win = finestraFinta('/vgc-overwhelm/#c=0.1.t1&c2=2.1.t1')
    apriVistaPiena([A, B], win)
    lasciaVistaPiena(win) // resize verso il laterale
    expect(win.url).toBe('/vgc-overwhelm/#c=0.1.t1&c2=2.1.t1')
    expect(vistaPienaInStato(win.history.state)).toBe(false)
    expect(win.voci).toBe(2) // nessuna voce in più
  })

  it('I2: dopo la rotazione «‹ Matrice» chiude al primo colpo e la cronologia non cresce', () => {
    const win = finestraFinta('/vgc-overwhelm/#c=0.1.t1')
    let piena // la decide solo il popstate di Indietro
    win.onPopstate(() => { piena = vistaPienaInStato(win.history.state) })
    apriVistaPiena([A], win)
    lasciaVistaPiena(win) // 375 → 900
    apriVistaPiena([A], win); piena = true // di nuovo a 375, tocco la fascia
    expect(chiudiVistaPiena(win)).toBe(false)
    expect(piena).toBe(false)
    expect(win.url).toBe('/vgc-overwhelm/#c=0.1.t1')
    expect(win.voci).toBe(3)
  })

  it('I2: senza vista piena aperta, lasciarla non tocca niente', () => {
    const win = finestraFinta('/vgc-overwhelm/#c=0.1.t1')
    lasciaVistaPiena(win)
    expect(win.url).toBe('/vgc-overwhelm/#c=0.1.t1')
    expect(win.voci).toBe(1)
  })

  it('I2: scriviIndirizzo non porta il marcatore della vista piena su un indirizzo senza v', () => {
    const win = finestraFinta('/vgc-overwhelm/#c=0.1.t1')
    apriVistaPiena([A], win)
    scriviIndirizzo({ first: B, second: null }, win)
    expect(win.url).toBe('/vgc-overwhelm/#c=2.1.t1')
    expect(vistaPienaInStato(win.history.state)).toBe(false)
  })
})

// Il markup dei tre modi (SSR, niente effetti): ruoli, lato e testi. Il comportamento
// (focus, Esc, popstate) non si prova qui: non c'è DOM.
describe('PannelloDettaglio: il markup di ciascun modo', () => {
  const slot = (extra) => ({ ...emptyPokemon(), ...extra })
  const ATK = slot({ key: 'garchomp', moves: ['earthquake'] })
  const DEF = slot({ key: 'amoonguss' })
  beforeAll(() => caricaLingua('it'))
  const voce = (ci) => ({ ri: 0, ci, dir: 't1', atkTeam: 'team1', atkIndex: 0, defTeam: 'team2', defIndex: ci, atk: ATK, def: DEF })
  const html = (modo, ci = 1) => renderToStaticMarkup(<PannelloDettaglio selection={[voce(ci)]} modo={modo} onClose={() => {}} />)

  it('colonna fissa (≥1181): il report senza finestra né «Chiudi»', () => {
    const h = html('colonna')
    expect(h).toContain('@container')
    expect(h).not.toContain('role="dialog"')
    expect(h).not.toContain(it_.ui.close)
  })

  it('laterale: dialogo NON modale da min(440px, 45vw), senza velo, a destra per la colonna 1 e a sinistra per la 4', () => {
    const d = html('laterale', 1)
    expect(d).toContain('role="dialog"')
    expect(d).not.toContain('aria-modal')
    expect(d).not.toContain('inset-0') // il velo: la matrice deve restare cliccabile
    expect(d).toContain('w-[min(440px,45vw)]')
    expect(d).toMatch(/class="[^"]*\bright-0\b/)
    expect(html('laterale', 4)).toMatch(/class="[^"]*\bleft-0\b/)
    expect(d).not.toContain(`>${it_.ui.close}<`)
    expect(d).toContain('motion-safe:animate-')
  })

  it('telefono: la fascia col riassunto; la vista piena con «‹ Matrice» solo se chiesta', () => {
    const chiusa = html('schermo-intero')
    expect(chiusa).toContain(it_.ui.detail_tap)
    // Nomi e numeri della fascia vengono dagli slot vivi dello store, che in SSR
    // zustand non espone (istantanea iniziale): si guardano nel browser, non qui.
    expect(chiusa).not.toContain(it_.ui.detail_back)
    const piena = renderToStaticMarkup(<PannelloDettaglio selection={[voce(1)]} modo="schermo-intero" apriPieno />)
    expect(piena).toContain(it_.ui.detail_back)
    expect(piena).toContain('aria-modal="true"')
  })
})
