// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useRef, lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import useCalcStore from './store/useCalcStore'
import TopBar from './components/TopBar'
import DamageTable from './components/DamageTable'
import TeamEditor from './components/TeamEditor'
import ErrorBoundary from './components/ErrorBoundary'
import Header from './components/Header'
import Footer from './components/Footer'
import Avviso from './components/Avviso'
import ControlBar from './components/ControlBar'
import AzioniCondivise from './components/AzioniCondivise'
import RegSelect from './components/RegSelect'
import DebugPanel from './components/DebugPanel'
import { IS_DEBUG } from './lib/debugBus'
import { modoDettaglio, chiedeVistaPiena, lasciaVistaPiena } from './lib/dettaglio'
import { selezioneOrfana } from './lib/selezioneVoce'

// Il dettaglio (e ReportPanel con lui) si scarica al primo clic su una cella.
const PannelloDettaglio = lazy(() => import('./components/PannelloDettaglio.jsx'))



// ─── App ──────────────────────────────────────────────────────────────────────

function App() {
  const { t } = useTranslation()
  const [reportSelection, setReportSelection] = useState(null)
  // `v=1` nell'indirizzo all'apertura: il dettaglio parte a schermo intero (solo su telefono).
  // Vale una volta: il dettaglio lo consuma al primo montaggio (`vistaPienaUsata`).
  const [apriPieno, setApriPieno] = useState(false)
  const vistaPienaUsata = useCallback(() => setApriPieno(false), [])
  // Ogni chiusura del dettaglio (Close, Esc) deseleziona la cella in DamageTable.
  const [chiusure, setChiusure] = useState(0)
  const chiudiDettaglio = useCallback(() => { setReportSelection(null); setChiusure(n => n + 1) }, [])
  // Uno slot scelto svuotato (Cancella): si chiude durante il render, prima che il dettaglio lo legga.
  if (useCalcStore(s => selezioneOrfana(reportSelection, s.team1, s.team2))) chiudiDettaglio()

  // Il modo del dettaglio segue la larghezza della finestra (lib/dettaglio.js).
  const [modo, setModo] = useState(() => modoDettaglio(globalThis.window?.innerWidth))
  useEffect(() => {
    const segui = () => {
      const m = modoDettaglio(window.innerWidth)
      // Uscendo dal telefono la vista piena si smonta senza Indietro: la voce perde v=1 e il marcatore.
      if (m !== 'schermo-intero') lasciaVistaPiena(window)
      setModo(m)
    }
    window.addEventListener('resize', segui)
    return () => window.removeEventListener('resize', segui)
  }, [])
  // Un ?share= illeggibile prima falliva in silenzio: due team vuoti e nessuna
  // spiegazione. Ora lo store lo segnala e qui lo diciamo.
  // Squadre vuote: il riquadro del dettaglio è alto quanto quello della matrice.
  const vuota = useCalcStore(s => !s.team1.some(p => p?.key) && !s.team2.some(p => p?.key))
  const shareError      = useCalcStore(s => s.shareError)
  const clearShareError = useCalcStore(s => s.clearShareError)
  const setTeam1Focus = useCalcStore(s => s.setTeam1Focus)
  const setTeam2Focus = useCalcStore(s => s.setTeam2Focus)

  // In useCallback perché `DamageTable` la usa dentro il proprio useCallback:
  // se cambiasse identità a ogni render di App — e App rirende a ogni
  // selezione — `handleSelect` cambierebbe con lei e il `memo` sulle celle
  // non salterebbe un solo render.
  const handleCellSelect = useCallback((sel, vistaPiena) => {
    setReportSelection(sel || null)
    setApriPieno(chiedeVistaPiena(vistaPiena, window.innerWidth))
    if (sel) {
      // Seleziona in background i tab del TeamEditor per attaccante e difensore
      // sel è un array — prendi il primo elemento
      const first = Array.isArray(sel) ? sel[0] : sel
      if (first) {
        const t1idx = first.atkTeam === 'team1' ? first.atkIndex : first.defIndex
        const t2idx = first.atkTeam === 'team2' ? first.atkIndex : first.defIndex
        setTeam1Focus(t1idx)
        setTeam2Focus(t2idx)
      }
    }
    // Niente scrollIntoView: il dettaglio non sta più sopra la matrice e non la sposta.
  }, [setTeam1Focus, setTeam2Focus])

  // Le schede «T1/T2 attacca» del dettaglio fanno lo stesso clic che si farebbe sulla matrice.
  const selezionaCella = useRef(null)
  const cambiaDirezione = useCallback((voce, dir) => selezionaCella.current?.(voce.ri, voce.ci, dir), [])

  const dettaglio = reportSelection && (
    <ErrorBoundary>
      <Suspense fallback={null}>
        <PannelloDettaglio selection={reportSelection} modo={modo} apriPieno={apriPieno} onVistaPienaUsata={vistaPienaUsata} onClose={chiudiDettaglio} onDirezione={cambiaDirezione} />
      </Suspense>
    </ErrorBoundary>
  )

  return (
    <div className="min-h-screen flex flex-col">
      {/* Skip link. Tre difetti corretti in P, tutti nello stesso punto:

          1. puntava a #main-content, e NESSUN elemento aveva quell'id — il
             link non portava da nessuna parte. È il difetto vero, ed è quello
             che `analisi-critica.md` §4.5 non aveva visto: descriveva il
             problema come cosmetico perché il file era stato letto, non usato.
          2. lo stato di focus era gestito con Object.assign sullo stile inline
             in onFocus/onBlur — cioè React che riscrive il DOM a mano per fare
             quello che una pseudo-classe CSS fa da sola.
          3. il testo era hardcoded in inglese in un'app bilingue.

          `sr-only` nasconde il link agli occhi lasciandolo agli screen reader;
          `focus:not-sr-only` lo rende visibile quando ci si arriva col Tab. */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-9999
                   focus:rounded-md focus:bg-brace focus:px-3 focus:py-1.5
                   focus:text-sm focus:font-medium focus:text-gray-900"
      >
        {t('ui.skip_to_content')}
      </a>

      {/* ── Navbar header ── */}
      <Header />

      {/* ── Contenuto principale ── */}
      {/* id="main-content": il bersaglio dello skip link qui sopra. Prima di P
          non esisteva in tutto src/, quindi il link cadeva nel vuoto. */}
      <main id="main-content" className="flex-1 px-3 py-3 sm:p-4">
        <div className="max-w-[1680px] mx-auto">

          {/* TopBar */}
          <TopBar />

          {/* DamageTable, e da 1181 px il dettaglio in colonna accanto (stato vuoto senza selezione).
              Largo 420 come nel mockup; sotto i 1241 px si stringe, o la matrice perde i nomi delle mosse. */}
          <div className={modo === 'colonna' ? 'grid grid-cols-[minmax(0,1fr)_clamp(360px,calc(100vw-821px),420px)] gap-4 items-start' : undefined}>
            <ErrorBoundary>
              <DamageTable onCellSelect={handleCellSelect} chiusure={chiusure} selezionaRef={selezionaCella} />
            </ErrorBoundary>
            {modo === 'colonna' && (
              <aside aria-label={t('ui.detail_title')} className={`mb-4 min-w-0 ${vuota ? 'self-stretch' : ''}`}>
                {dettaglio || (
                  <div className={`rounded-xl border border-line bg-gray-900 p-4 ${vuota ? 'h-full' : ''}`}>
                    <h2 className="text-sm font-medium text-gray-100">{t('report.selected_matchup')}</h2>
                    <p className="py-6 text-center text-xs leading-normal text-gray-400">{t('ui.detail_empty')}</p>
                  </div>
                )}
              </aside>
            )}
          </div>

          {/* ControlBar */}
          {shareError && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-3 rounded-lg border border-amber-600/50 bg-amber-900/25 px-3 py-2 text-xs text-amber-200"
            >
              <span className="flex-1">{t('ui.share_error')}</span>
              <button
                type="button"
                onClick={clearShareError}
                className="shrink-0 rounded border border-amber-600/50 px-2 py-1 font-medium hover:bg-amber-800/40"
              >
                {t('ui.dismiss')}
              </button>
            </div>
          )}

          <ControlBar />

          {/* Sul telefono Libreria, Condividi e la reg stanno qui, sopra gli editor:
              nell'intestazione sotto i 721 px restano logo, pillola e lingua (mockup A-v2). */}
          <div className="min-[721px]:hidden mb-3 flex flex-wrap items-center gap-2">
            <AzioniCondivise className="flex items-center gap-2" />
            <RegSelect className="min-h-11" />
          </div>

          {/* TeamEditor — 1 colonna su mobile, 2 su desktop */}
          <ErrorBoundary>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <TeamEditor team="team1" />
              <TeamEditor team="team2" />
            </div>
          </ErrorBoundary>

        </div>
      </main>

      {/* ── Footer ── */}
      <Footer />
      <Avviso />

      {/* Dettaglio laterale o su telefono: fuori dal flusso (fixed), qui in fondo */}
      {modo !== 'colonna' && dettaglio}

      {/* Pannello di debug: solo con ?debug=yes nell'URL */}
      {IS_DEBUG && <DebugPanel />}

    </div>
  )
}

export default App