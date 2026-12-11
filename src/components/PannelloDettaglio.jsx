// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ReportPanel, { FasciaDettaglio } from './ReportPanel'
import useTrappolaFocus from '../hooks/useTrappolaFocus'
import { latoPannello, apriVistaPiena, rimarcaVistaPiena, chiudiVistaPiena, vistaPienaInStato, escChiudeLaterale } from '../lib/dettaglio'
import { scriviIndirizzo } from '../lib/selezioneVoce'

/**
 * L'ospite del dettaglio della matrice: ReportPanel, invariato, in tre modi
 * (`modoDettaglio`, lib/dettaglio.js). Le regole stanno nelle funzioni pure;
 * qui c'è solo il cablaggio. Si carica al primo clic su una cella (lazy in App).
 *
 * - colonna (≥1181): solo il contenuto; il riquadro fisso e lo stato vuoto sono in App.
 * - laterale (721–1180): pannello NON modale dal lato opposto alla cella; la matrice resta
 *   cliccabile (cumulativo, altra cella). Niente velo né trappola: quella è solo dello schermo intero.
 * - schermo-intero (≤720): fascia in basso; toccandola, vista piena con voce di cronologia `v=1`.
 */
export default function PannelloDettaglio({ selection, onClose, onDirezione, modo, apriPieno = false, onVistaPienaUsata }) {
  // `v=1` vale una volta: consumato al primo montaggio, qualunque sia il modo. Un cambio
  // di modo dopo (rotazione) non riapre la vista piena e non aggiunge voci di cronologia.
  useEffect(() => { onVistaPienaUsata?.() }, []) // eslint-disable-line react-hooks/exhaustive-deps -- solo al montaggio
  // Una card sola (mockup): in colonna la card è questa; nel laterale è il pannello; nella vista piena niente card.
  if (modo === 'colonna') return <div className="@container rounded-xl border border-line bg-gray-900 p-4"><ReportPanel selection={selection} onDirezione={onDirezione} /></div>
  if (modo === 'laterale') return <Laterale selection={selection} onClose={onClose} onDirezione={onDirezione} />
  return <Telefono selection={selection} apriPieno={apriPieno} onDirezione={onDirezione} />
}

function Laterale({ selection, onClose, onDirezione }) {
  const { t } = useTranslation()
  const rif = useRef(null)
  const ritorno = useRef(null)
  const destra = latoPannello(selection[0].ci) === 'destra'

  // A ogni cella scelta si ricorda da dove si arriva: alla chiusura il focus torna lì.
  useEffect(() => {
    if (!rif.current.contains(document.activeElement)) ritorno.current = document.activeElement
  }, [selection])

  // All'apertura da una cella il focus entra nel pannello (Tab può uscirne: non è modale).
  // Se invece il pannello nasce da un resize col focus altrove (editor), non lo si ruba.
  useEffect(() => {
    const el = rif.current
    const attivo = document.activeElement
    if (!attivo || attivo === document.body || attivo.closest('[role="grid"]')) el.focus()
    return () => {
      // Alla chiusura il focus torna alla cella; se la cella non c'è più, alla prima della matrice.
      // Se nel frattempo il focus è andato altrove (fuori dal pannello), resta lì.
      const ora = document.activeElement
      if (ora && ora !== document.body && !el.contains(ora)) return
      const cella = ritorno.current?.isConnected ? ritorno.current : document.querySelector('[role="grid"] [tabindex="0"]')
      cella?.focus()
    }
  }, [])

  // Esc da qualunque punto del pannello o della matrice (lib/dettaglio.js).
  useEffect(() => {
    const sulTasto = (e) => { if (e.key === 'Escape' && escChiudeLaterale(e.target, rif.current)) onClose() }
    document.addEventListener('keydown', sulTasto)
    return () => document.removeEventListener('keydown', sulTasto)
  }, [onClose])

  // Linee e ombra leggera del mockup, l'ombra verso il lato da cui il pannello entra.
  // Il pannello è la card (fondo card, 16 px); titolo e Copia stanno nel report,
  // su una riga sola. Niente anello sul pannello: vedi `[tabindex="-1"]` in index.css.
  return (
    <div ref={rif} role="dialog" aria-label={t('ui.detail_title')} tabIndex={-1}
      className={`fixed inset-y-0 z-40 w-[min(440px,45vw)] overflow-y-auto bg-gray-900 p-4 ${destra
        ? 'right-0 rounded-l-xl border-l border-line shadow-[-8px_0_24px_rgba(0,0,0,.35)] motion-safe:animate-[entra-da-destra_200ms_ease-out]'
        : 'left-0 rounded-r-xl border-r border-line shadow-[8px_0_24px_rgba(0,0,0,.35)] motion-safe:animate-[entra-da-sinistra_200ms_ease-out]'}`}>
      <div className="@container"><ReportPanel selection={selection} onDirezione={onDirezione} /></div>
    </div>
  )
}

function Telefono({ selection, apriPieno, onDirezione }) {
  // `v=1` nell'indirizzo apre subito la vista piena.
  const [pieno, setPieno] = useState(apriPieno)
  const fascia = useRef(null)

  // Con v=1 la voce della vista piena si aggiunge al montaggio; il controllo sullo stato
  // la rende idempotente (StrictMode esegue l'effetto due volte).
  useEffect(() => {
    if (apriPieno && !vistaPienaInStato(window.history.state)) apriVistaPiena(selection, window)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- solo al montaggio

  // Indietro (e Avanti) decidono dalla voce corrente.
  useEffect(() => {
    const segui = () => setPieno(vistaPienaInStato(window.history.state))
    window.addEventListener('popstate', segui)
    return () => window.removeEventListener('popstate', segui)
  }, [])

  // Chiusa la vista piena, il focus torna sulla fascia, e l'indirizzo alla selezione attuale:
  // la voce su cui si torna può ancora dire la direzione di prima del cambio di scheda.
  const eraPieno = useRef(pieno)
  useEffect(() => {
    if (eraPieno.current && !pieno) {
      scriviIndirizzo({ first: selection[0], second: selection[1] ?? null }, window)
      fascia.current?.focus()
    }
    eraPieno.current = pieno
  }, [pieno]) // eslint-disable-line react-hooks/exhaustive-deps -- solo all'apertura e alla chiusura

  // Le schede cambiano la selezione dalla vista piena: la matrice riscrive l'indirizzo senza `v=1`,
  // e senza rimarcarla la chiusura lascerebbe una voce di cronologia in più.
  const daRimarcare = useRef(false)
  const cambiaDirezione = (voce, dir) => {
    daRimarcare.current = vistaPienaInStato(window.history.state)
    onDirezione?.(voce, dir)
  }
  useEffect(() => {
    if (daRimarcare.current) rimarcaVistaPiena(selection, window)
    daRimarcare.current = false
  }, [selection])

  const apri = () => { apriVistaPiena(selection, window); setPieno(true) }
  const chiudi = () => { if (chiudiVistaPiena(window)) setPieno(false) }

  return (
    <>
      <div aria-hidden="true" className="h-36" />
      <FasciaDettaglio selection={selection} onApri={apri} rif={fascia} />
      {pieno && <VistaPiena selection={selection} onChiudi={chiudi} onDirezione={cambiaDirezione} />}
    </>
  )
}

function VistaPiena({ selection, onChiudi, onDirezione }) {
  const { t } = useTranslation()
  const rif = useRef(null)
  const sulTasto = useTrappolaFocus(rif, onChiudi)
  return (
    <div ref={rif} role="dialog" aria-modal="true" aria-label={t('ui.detail_title')} tabIndex={-1} onKeyDown={sulTasto}
      className="fixed inset-0 z-40 flex flex-col bg-gray-950">
      <div className="flex h-13 flex-none items-center border-b border-line px-2">
        <button type="button" data-autofocus onClick={onChiudi}
          className="min-h-11 px-3 text-sm text-gray-100">
          {t('ui.detail_back')}
        </button>
      </div>
      <div className="@container flex-1 overflow-y-auto p-3">
        <ReportPanel selection={selection} onDirezione={onDirezione} />
      </div>
    </div>
  )
}
