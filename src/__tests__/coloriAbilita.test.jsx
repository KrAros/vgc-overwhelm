// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * src/__tests__/coloriAbilita.test.jsx
 *
 * Che colore ha il riquadro di ogni abilità, e in quale stato.
 *
 * ─── PERCHÉ ESISTE ─────────────────────────────────────────────────────────
 *
 * Prima della sessione Q **nessun test importava `AbilityFlags`**. Verificato
 * sugli import, non cercando il nome: i file che il `grep` segnalava
 * contenevano `abilityFlags`, il campo dati, non il componente.
 *
 * Significa che i colori si potevano riscrivere tutti — compreso sbagliarli —
 * senza che una sola riga diventasse rossa. Zero casi capaci di muoversi, cioè
 * il criterio vuoto che le regole di ingaggio vietano.
 *
 * ─── COSA HA MOSTRATO LA FOTOGRAFIA ────────────────────────────────────────
 *
 * Che convivevano DUE convenzioni opposte, più una terza:
 *
 *   guidati dallo stato   chlorophyll, defiant, competitive
 *                         grigio quando spento, colorato quando attivo
 *   colore fisso          flash fire, multiscale, supreme overlord, intimidate
 *                         stesso colore acceso e spento: cambia solo il testo
 *   semantici             le dieci di COLOR_MAP, colore per «cosa fa»
 *
 * E `competitive` si accendeva di ROSA nella stessa identica condizione in cui
 * `defiant` si accende di verde.
 *
 * ─── COME SI LEGGE QUESTO FILE ─────────────────────────────────────────────
 *
 * La tabella è una CARATTERIZZAZIONE: non dice come dovrebbe essere, dice
 * com'era il giorno in cui è stata scattata. Ogni riga che cambia durante la
 * sessione va cambiata a mano e attribuita — è il modo in cui il colore nuovo
 * diventa una decisione invece di un effetto collaterale.
 */

import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { AbilitySelect, ItemSearch } from '../components/editor/SearchSelects.jsx'
import gapNoti from '../data/gapNoti.json' with { type: 'json' }
import it_ from '../locales/it.json' with { type: 'json' }

// I colori e le descrizioni del riquadro sotto le chips non esistono più
// (restano solo il contatore di Supreme Overlord e la levetta sul chip): qui
// resta l'avviso «non calcolata», che sta sul chip.
/**
 * ─────────────────────────────────────────────────────────────────────────
 * SESSIONE EE — l'avviso «non calcolata» non deve spostare il layout
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Era un secondo blocco sotto la descrizione, e aggiungeva 40 px: cambiando
 * Pokémon la riga «Stat», i cursori e le mosse saltavano. Ora è un segnalino
 * inline nella stessa riga della descrizione — misurato, y(Stat) resta 917 px
 * in tutti e tre i casi, dove col blocco scendeva a 957.
 *
 * Il colore lo sorvegliava già il blocco qui sopra. La FORMA no: rimettendo il
 * riquadro dentro la descrizione, i test dei colori restavano tutti verdi.
 * Trovato provando la perturbazione, non ragionandoci.
 */
describe('l’avviso «non calcolata» sta sul chip, in un posto solo', () => {
  /**
   * ─── DOVE STA, E PERCHÉ NON PIÙ NELLA DESCRIZIONE ──────────────────────
   *
   * Nella sessione EE il segnalino stava dentro il riquadro della descrizione
   * (per non aggiungere altezza). Dal pannello a chip vive sul chip
   * dell'abilità, come triangolo ambra, e la frase intera è in fondo al popup:
   * la descrizione dice cosa fa l'abilità nel gioco, il chip dice che noi non
   * la calcoliamo. Stesso criterio di EE — niente blocco che sposta il layout —
   * ma un posto solo invece di tre forme.
   *
   * Il segnale è un FRATELLO del bottone, non un figlio: dentro un <button> i
   * figli perdono il proprio ruolo e l'`aria-label` non lo leggerebbe nessuno.
   */
  const CON_ENTRAMBI = gapNoti.abilita.find(
    a => (it_.abilities_desc?.[a.replace(/ /g, '-')] ?? '').length > 40,
  )
  const chip = (ability) => renderToStaticMarkup(<AbilitySelect value={ability} abilities={[ability]} onChange={() => {}} />)

  it('il caso di prova ha davvero sia descrizione sia avviso', () => {
    expect(CON_ENTRAMBI, 'nessuna abilità nel divario ha una descrizione: caso di prova impossibile').toBeTruthy()
    expect(chip(CON_ENTRAMBI)).toMatch(/role="note"/)
  })

  it('sul chip è un <span> accanto al bottone, mai un blocco', () => {
    const html = chip(CON_ENTRAMBI)
    expect(html, 'un <div role="note"> è il riquadro a blocco').not.toMatch(/<div[^>]*role="note"/)
    expect(html).toMatch(/<span[^>]*role="note"/)
    expect(html.replace(/<button[\s\S]*?<\/button>/, ''), 'l’avviso non sta dentro il bottone').toMatch(/role="note"/)
  })

  it('porta con sé la frase intera', () => {
    const aria = chip(CON_ENTRAMBI).match(/<span[^>]*role="note"[^>]*aria-label="([^"]*)"/)
    expect(aria?.[1]?.length ?? 0).toBeGreaterThan(25)
  })

  /** Il controllo che si muove: senza, il blocco passerebbe anche con l'avviso
   *  sempre acceso. */
  it('un’abilità fuori dal divario non lo porta', () => {
    expect(chip('intimidate')).not.toMatch(/role="note"/)
  })

  it('lo strumento nel divario lo porta, e uno calcolato no', () => {
    const conAvviso = renderToStaticMarkup(<ItemSearch value={gapNoti.strumenti[0]} onChange={() => {}} />)
    expect(conAvviso).toMatch(/<span[^>]*role="note"/)
    expect(renderToStaticMarkup(<ItemSearch value="leftovers" onChange={() => {}} />)).not.toMatch(/role="note"/)
  })
})
