// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * src/__tests__/controlBar.test.jsx
 *
 * `ControlBar.jsx` era al 31%. Dal rework S3 contiene solo i modificatori di
 * squadra, in un solo albero per telefono e desktop: le azioni sono andate
 * dove agiscono (vedi `azioniAlPosto.test.jsx`).
 *
 * ─── COSA SORVEGLIA ────────────────────────────────────────────────────────
 *
 *   · ogni pulsante ha un nome accessibile (testo o `aria-label`);
 *   · i modificatori di Team 1 e Team 2 sono gli stessi dodici, nello stesso
 *     ordine, e quelli del telefono sono gli stessi del desktop;
 *   · i toggle dichiarano il proprio stato con `aria-pressed`, e a stato
 *     iniziale nessun modificatore è attivo.
 *
 * Non copre: il click dei toggle,
 * che richiede un DOM — vedi `modals.test.jsx` per il perché non c'è jsdom.
 */

import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import useCalcStore from '../store/useCalcStore'
import ControlBar from '../components/ControlBar.jsx'
import ModificatoriTeam from '../components/ModificatoriTeam.jsx'

beforeAll(() => caricaLingua('it'))

const html = () => renderToStaticMarkup(<ControlBar />)

const bottoni = (h) => [...h.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map(m => {
  const attr = (n) => m[1].match(new RegExp(` ${n}="([^"]*)"`))?.[1]
  return {
    ariaLabel: attr('aria-label'),
    pressed: attr('aria-pressed'),
    testo: m[2].replace(/<[^>]+>/g, '').trim(),
  }
})
const nome = (b) => b.ariaLabel || b.testo

/**
 * Il markup del riquadro di una squadra: da «Team 1» a «Team 2», e da «Team 2»
 * alla fine. I gruppi per lato stanno DENTRO il riquadro, quindi la fetta non
 * si può chiudere al primo `role="group"`.
 */
function gruppo(h, etichetta) {
  const i = h.indexOf(`role="group" aria-label="${etichetta}"`)
  expect(i, `gruppo «${etichetta}»`).toBeGreaterThan(-1)
  const fine = h.indexOf('role="group" aria-label="Team 2"', i + 10)
  return h.slice(i, fine > -1 ? fine : undefined)
}

// I nomi accessibili dei dodici interruttori PRIMA di S3, letti dalla barra
// del desktop (testo) e del telefono (aria-label): erano gli stessi. Qui
// nell'ordine nuovo, per lato. Se uno sparisce o cambia nome, il test è rosso.
const DODICI = [
  'Altruismo', 'Critico',                                 // se attacca
  'Riflesso', 'Schermoluce', 'Velaurora', 'Protezione',   // se difende
  'Ventoincoda',                                          // velocità
  'Amicoscudo', 'Batteria', 'Fonte Energetica', 'Spiritoferreo', 'Regalfiore', // alleato
]

// Il campo dello store che ciascuno legge (e che il suo clic passa a toggleModifier).
const CAMPO = {
  Altruismo: 'helpingHand', Critico: 'crit', Riflesso: 'reflect', Schermoluce: 'lightScreen',
  Velaurora: 'auroraVeil', Protezione: 'protect', Ventoincoda: 'tailwind',
  Amicoscudo: 'friendGuard', Batteria: 'battery', 'Fonte Energetica': 'powerSpot',
  Spiritoferreo: 'steelySpirit', Regalfiore: 'flowerGift',
}

const spenti = () => Object.fromEntries(Object.values(CAMPO).map(k => [k, { t1: false, t2: false }]))
const riquadro = (valori, lato = 't1') =>
  renderToStaticMarkup(<ModificatoriTeam lato={lato} nome={lato === 't1' ? 'Team 1' : 'Team 2'} valori={valori} onToggle={() => {}} />)
const toggle = (h) => bottoni(h).filter(b => b.pressed !== undefined)

describe('struttura', () => {
  it('la sezione è intitolata e ha un gruppo per squadra', () => {
    const h = html()
    expect(h).toMatch(/<div role="region" aria-labelledby="[^"]+"/)
    expect(h).toContain('role="group" aria-label="Team 1"')
    expect(h).toContain('role="group" aria-label="Team 2"')
  })

  it('c\'è parecchio da guardare (altrimenti i controlli sotto non verificano niente)', () => {
    expect(bottoni(html()).length).toBeGreaterThan(20)
  })
})

describe('nomi accessibili', () => {
  it('ogni pulsante ha un nome', () => {
    const senza = bottoni(html()).filter(b => !nome(b))
    expect(senza).toEqual([])
  })
})

describe('modificatori di squadra', () => {
  it('la sezione prende il nome dal titolo', () => {
    const h = html()
    const id = h.match(/<span id="([^"]+)"[^>]*>Modificatori di squadra<\/span>/)[1]
    expect(h).toContain(`aria-labelledby="${id}"`)
  })

  it('nessuno è attivo a stato iniziale', () => {
    const attivi = toggle(html()).filter(b => b.pressed !== 'false')
    expect(attivi).toEqual([])
  })

  it('i dodici interruttori e i loro nomi restano quelli di oggi, per entrambe le squadre', () => {
    const h = html()
    expect(toggle(gruppo(h, 'Team 1')).map(nome)).toEqual(DODICI)
    expect(toggle(gruppo(h, 'Team 2')).map(nome)).toEqual(DODICI)
  })

  it('un solo albero di modificatori: 24 interruttori in pagina, non 48', () => {
    expect(bottoni(html()).filter(b => DODICI.includes(nome(b)))).toHaveLength(24)
  })

  it('i quattro gruppi per lato, nell\'ordine Attacca / Difende / Velocità / Alleato', () => {
    const t1 = gruppo(html(), 'Team 1')
    const pos = ['>Attacca<', '>Difende<', 'Velocità', '>Alleato<'].map(e => t1.indexOf(e))
    expect(pos.every(p => p > -1), pos.join()).toBe(true)
    expect([...pos].sort((a, b) => a - b)).toEqual(pos)
  })

  it('ogni chip è un pulsante type=button con aria-pressed', () => {
    const t1 = gruppo(html(), 'Team 1')
    const chip = [...t1.matchAll(/<button([^>]*)>/g)].map(m => m[1]).filter(a => a.includes('aria-pressed'))
    expect(chip).toHaveLength(12)
    for (const a of chip) expect(a).toContain('type="button"')
  })

  const testata = (h) => h.match(/<header[^>]*>(.*?)<\/header>/s)[1].replace(/<[^>]+>/g, ' ')

  it('l\'intestazione dice «nessun modificatore» se non ce n\'è nessuno', () => {
    expect(testata(riquadro(spenti()))).toMatch(/Team 1\s+nessun modificatore/)
  })

  it('l\'intestazione elenca gli attivi', () => {
    const h = riquadro({ ...spenti(), helpingHand: { t1: true, t2: false }, reflect: { t1: true, t2: false } })
    expect(testata(h)).toContain('Altruismo · Riflesso')
    expect(testata(h)).not.toContain('nessun modificatore')
  })

  it('niente da aprire: tutti i gruppi, alleato compreso, sono sempre in vista', () => {
    expect(riquadro(spenti())).not.toContain('<details')
  })

  it('ogni chip legge il proprio campo dello store, sul proprio lato', () => {
    for (const lato of ['t1', 't2']) {
      for (const [n, campo] of Object.entries(CAMPO)) {
        const h = riquadro({ ...spenti(), [campo]: { [lato]: true, [lato === 't1' ? 't2' : 't1']: false } }, lato)
        const premuti = toggle(h).filter(b => b.pressed === 'true').map(nome)
        expect(premuti, `${campo} su ${lato}`).toEqual([n])
        expect(h, campo).toContain(`data-mod="${campo}"`)
        // e dall'altro lato lo stesso campo non accende niente
        const altro = riquadro({ ...spenti(), [campo]: { [lato]: true } }, lato === 't1' ? 't2' : 't1')
        expect(toggle(altro).filter(b => b.pressed === 'true'), `${campo} da ${lato}`).toEqual([])
      }
    }
  })

  it('c\'è la riga della descrizione, annunciata, con l\'invito a passarci sopra', () => {
    expect(riquadro(spenti())).toMatch(/<p[^>]*aria-live="polite"[^>]*>[^<]*modificatore[^<]*<\/p>/)
  })
})

describe('sezione richiudibile', () => {
  const iniziale = useCalcStore.getInitialState()
  const copia = { ...iniziale }
  afterEach(() => Object.assign(iniziale, copia))

  const intestazione = (h) => h.match(/<h2[^>]*><button([^>]*)>(.*?)<\/button><\/h2>/s)
  const testo = (h) => intestazione(h)[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  const corpo = (h) => h.match(new RegExp(`<div id="${intestazione(h)[1].match(/aria-controls="([^"]+)"/)[1]}"([^>]*)>`))[1]

  it('chiusa di partenza: intestazione-pulsante, riquadri nascosti', () => {
    const h = html()
    expect(intestazione(h)[1]).toContain('type="button"')
    expect(intestazione(h)[1]).toContain('aria-expanded="false"')
    expect(corpo(h)).toContain('hidden=""')
    expect(testo(h)).toBe('Modificatori di squadra Team 1: nessuno Team 2: nessuno')
  })

  it('aperta: aria-expanded vero e riquadri in vista', () => {
    const h = renderToStaticMarkup(<ControlBar apertaIniziale />)
    expect(intestazione(h)[1]).toContain('aria-expanded="true"')
    expect(corpo(h)).not.toContain('hidden=""')
  })

  it('il riepilogo elenca gli attivi per squadra, in ambra e senza pallino', () => {
    iniziale.helpingHand = { t1: true, t2: false }
    iniziale.reflect = { t1: true, t2: false }
    const h = html()
    expect(testo(h)).toBe('Modificatori di squadra Team 1 Altruismo · Riflesso Team 2: nessuno')
    expect(intestazione(h)[2].match(/text-brace/g)).toHaveLength(1)
    expect(intestazione(h)[2]).not.toContain('rounded-full')
  })
})
