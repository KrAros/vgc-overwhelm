// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * Avviso a comparsa e conferme distruttive in finestra.
 * Non copre i clic (aprire, annullare, confermare): niente jsdom, verificati nel browser.
 */

import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import useCalcStore from '../store/useCalcStore'
import Avviso from '../components/Avviso.jsx'
import ConfermaModale from '../components/ConfermaModale.jsx'

beforeAll(() => caricaLingua('it'))

const iniziale = useCalcStore.getInitialState()
afterEach(() => { iniziale.avviso = ''; vi.useRealTimers() })

describe('avviso', () => {
  it('si spegne dopo 2,5 secondi, e uno nuovo riparte da capo', () => {
    vi.useFakeTimers()
    const { mostraAvviso } = useCalcStore.getState()
    mostraAvviso('primo')
    vi.advanceTimersByTime(2000)
    mostraAvviso('secondo')
    vi.advanceTimersByTime(2000)
    expect(useCalcStore.getState().avviso).toBe('secondo')
    vi.advanceTimersByTime(500)
    expect(useCalcStore.getState().avviso).toBe('')
  })

  it('la regione role="status" c\'è anche da vuota, così il lettore di schermo la annuncia', () => {
    expect(renderToStaticMarkup(<Avviso />)).toMatch(/^<div role="status"[^>]*><\/div>$/)
    iniziale.avviso = 'Team 1 copiato!'
    expect(renderToStaticMarkup(<Avviso />)).toContain('Team 1 copiato!')
  })
})

describe('conferma distruttiva in finestra', () => {
  // Dentro il test, non al caricamento del file: l'italiano arriva nel beforeAll.
  const html = () => renderToStaticMarkup(
    <ConfermaModale titolo="Svuotare il Team 1?" testo="Perdi 1 Pokémon." azione="Svuota Team 1" onAnnulla={() => {}} onConferma={() => {}} />,
  )

  it('è una finestra col titolo come nome, la ✕ e il testo', () => {
    const h = html()
    expect(h).toMatch(/role="dialog" aria-modal="true" aria-label="Svuotare il Team 1\?"/)
    expect(h).toContain('aria-label="Chiudi"')
    expect(h).toContain('Perdi 1 Pokémon.')
  })

  it('il focus parte su Annulla, non sull\'azione che cancella', () => {
    const h = html()
    expect(h).toMatch(/<button[^>]*data-autofocus="true"[^>]*>Annulla<\/button>/)
    expect(h).toMatch(/<button(?![^>]*data-autofocus)[^>]*>Svuota Team 1<\/button>/)
  })
})
