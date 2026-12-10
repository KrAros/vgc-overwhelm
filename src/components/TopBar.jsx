// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { Fragment, lazy, Suspense, useEffect, useRef, useState } from 'react'
import useCalcStore from '../store/useCalcStore'
import useBordiScorrimento from '../hooks/useBordiScorrimento'
import { useTranslation } from 'react-i18next'
import { FIELDS, WEATHERS, vociRiassunto, foglioSulTelefono } from '../lib/condizioni'
import ErrorBoundary from './ErrorBoundary'

// Lazy come i modali: caricato subito costava 1,29 kB gzip sul primo carico, lazy 0,28 (misurato in S3).
const FoglioCondizioni = lazy(() => import('./FoglioCondizioni'))

// Chip uniformi come nel mockup A-v2 (`chip` in index.css): niente colore per campo o meteo,
// l'attivo ha sfondo raise e pallino ambra.
function Btn({ label, active, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className="chip min-h-7">
      {label}
    </button>
  )
}

export default function TopBar() {
  const { t } = useTranslation()
  /**
   * ─── LA STRISCIA SCORRE, E FINO A OGGI NON LO DICEVA ─────────────────────
   *
   * Misurato su dodici larghezze: il bottone «Sole» sta FUORI dal bordo destro
   * del contenitore da 640 px fino a poco oltre i 1000 — 323 px fuori a 640,
   * 129 a 834, 63 a 900 — e rientra solo a 1024. La barra di scorrimento
   * occupa **zero** pixel di altezza, cioè è nascosta: niente dice che ci sia
   * dell'altro. Su un tablet metà delle condizioni di campo non esiste.
   *
   * Il banco non poteva vederlo per due ragioni insieme: misura a 360, dove al
   * suo posto va il ramo `sm:hidden`, ed **esclude di proposito** i contenitori
   * `overflow-x: auto` come «scorrimento voluto». È la regola di P-2 — le
   * esclusioni di un criterio sono dove si nasconde il difetto.
   *
   * La soluzione è quella già scritta e collaudata in U per la matrice: due
   * sfumature accese solo finché si può ancora scorrere in quella direzione.
   * Una sfumatura fissa costerebbe due righe, ma mentirebbe quando sei in
   * fondo — cioè proprio quando cerchi conferma di aver visto tutto.
   */
  const striscia = useRef(null)
  const bordi = useBordiScorrimento(striscia)
  const trickRoom    = useCalcStore(s => s.trickRoom)
  const doubleTarget = useCalcStore(s => s.doubleTarget)
  const weather      = useCalcStore(s => s.weather)
  const terrain      = useCalcStore(s => s.terrain)

  const toggleTrickRoom    = useCalcStore(s => s.toggleTrickRoom)
  const toggleDoubleTarget = useCalcStore(s => s.toggleDoubleTarget)
  const setWeather         = useCalcStore(s => s.setWeather)
  const setTerrain         = useCalcStore(s => s.setTerrain)

  // Il foglio del telefono. Chiuso, il focus torna sulla riga: lo si rimette qui
  // perché su iOS il tocco non mette a fuoco il pulsante, e la trappola tornerebbe al body.
  const [foglioAperto, setFoglioAperto] = useState(false)
  const riga = useRef(null)
  const eraAperto = useRef(false)
  // Oltre i 720 px (rotazione) la riga è nascosta: il focus va al primo chip desktop.
  useEffect(() => {
    if (eraAperto.current && !foglioAperto)
      (foglioSulTelefono(window.innerWidth) ? riga.current : striscia.current?.querySelector('button'))?.focus()
    eraAperto.current = foglioAperto
  }, [foglioAperto])
  // Il foglio esiste solo sul telefono: se la finestra si allarga oltre i 720 px, si chiude.
  useEffect(() => {
    if (!foglioAperto) return
    const segui = () => { if (!foglioSulTelefono(window.innerWidth)) setFoglioAperto(false) }
    window.addEventListener('resize', segui)
    return () => window.removeEventListener('resize', segui)
  }, [foglioAperto])
  const valori = { trickRoom, doubleTarget, terrain, weather }

  return (
    <div role="group" aria-label={t("aria.battle_conditions")} className="bg-gray-900 rounded-xl border border-line px-4 py-3 mb-4 max-[721px]:p-0">

      {/* ── DESKTOP (da 721 px): layout orizzontale originale ── */}
      {/* Le sfumature sono `aria-hidden`: non aggiungono informazione a chi non
          vede, che raggiunge i bottoni con la tastiera comunque. */}
      <div className="relative hidden min-[721px]:block">
      {bordi.inizio && (
        <div aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-8 z-30
                     bg-gradient-to-r from-gray-900 to-transparent" />
      )}
      {bordi.fine && (
        <div aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 z-30
                     bg-gradient-to-l from-gray-900 to-transparent" />
      )}
      {/* ─── VA A CAPO INVECE DI SCORRERE ──────────────────────────────────
          Le sfumature qui sopra dichiarano lo scorrimento, ma dichiararlo non
          basta per dei CONTROLLI: la matrice è una griglia di dati e scorrerla
          è normale, mentre un bottone che non si vede è un bottone che non
          esiste. Misurato prima: «Sole» stava 323 px fuori a 640 e 129 a 834.

          Una riga sola da 1110 px circa: le scelte di ogni gruppo sono unite
          (`.seg`) e i gruppi si distribuiscono sulla larghezza. Sotto va a
          capo con `flex-wrap`. Le sfumature restano come rete: se un giorno il contenuto crescesse
          ancora, tornerebbero ad accendersi da sole. */}
      <div ref={striscia} className="flex flex-wrap justify-between gap-x-4 gap-y-2 items-center overflow-x-auto">

        {/* Opzioni. Anche Distortozona è una mossa: l'etichetta viene da
            `moves`, la fonte unica dei nomi (la copia in `ui.trick_room` era
            rimasta «Trick Room» anche in italiano). */}
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-xs text-gray-400">{t("ui.options")}</span>
          <Btn label={t("moves.trick room")} active={trickRoom} onClick={toggleTrickRoom} />
        </div>

        {/* ─── Avversari in campo (fino a S3 «Nemici») ─────────────────────
            Era un interruttore chiamato «2× Target», acceso o spento. Il
            problema non era il nome: era che uno stato spento non dice cosa
            sia lo stato spento. «2× Target» disattivato significa un
            bersaglio solo, ma per saperlo bisognava conoscere il codice.
            Due bottoni con l'etichetta sopra rendono visibili entrambe le
            possibilità, e quale delle due è attiva.

            La chiave nello store resta `doubleTarget`: cambiarla romperebbe
            in silenzio i link condivisi già in giro (sessione C). `true` = 2
            nemici = penalità d'area ×0.75, verificato in calcEngine:519. */}
        {/* Due chip da 28 px come il mockup (prima un segmento giallo da 24). */}
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-xs text-gray-400">{t("ui.enemies_on_field")}</span>
          <div className="seg" role="group" aria-label={t("ui.enemies_on_field")}>
            {[true, false].map(due => (
              <Btn key={String(due)} label={due ? '2' : '1'} active={doubleTarget === due}
                onClick={() => { if (doubleTarget !== due) toggleDoubleTarget() }} />
            ))}
          </div>
        </div>

        {/* Campo */}
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-xs text-gray-400">{t("ui.field")}</span>
          <div className="seg" role="group" aria-label={t("ui.field")}>
            <Btn label={t("ui.none")} active={!terrain} onClick={() => setTerrain(null)} />
            {FIELDS.map(f => (
              <Btn key={f.key} label={t("ui." + f.key)} active={terrain === f.key} onClick={() => setTerrain(f.key)} />
            ))}
          </div>
        </div>

        {/* Meteo */}
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-xs text-gray-400">{t("ui.weather")}</span>
          <div className="seg" role="group" aria-label={t("ui.weather")}>
            <Btn label={t("ui.none")} active={!weather} onClick={() => setWeather(null)} />
            {WEATHERS.map(w => (
              <Btn key={w.key} label={t("ui." + w.key)} active={weather === w.key} onClick={() => setWeather(w.key)} />
            ))}
          </div>
        </div>

      </div>
      </div>

      {/* ── TELEFONO (fino a 720 px): una riga che riassume, un foglio che sceglie ──
          Le stesse tredici scelte del desktop (condizioniTelefono.test.jsx), che
          prima erano due righe di bottoni e due <select>: la riga dice cosa è
          attivo e la matrice parte subito sotto. Il foglio si monta solo aperto. */}
      <button ref={riga} type="button" aria-haspopup="dialog" aria-expanded={foglioAperto}
        onClick={() => setFoglioAperto(true)}
        className="min-[721px]:hidden flex w-full min-h-11 items-center gap-2 rounded-xl px-3 text-left text-sm">
        <span className="shrink-0 text-gray-300">{t('condizioni.titolo')}</span>
        <span className="min-w-0 flex-1 truncate text-gray-100">
          {vociRiassunto(valori, t).map((v, i) => (
            <Fragment key={i}><span> · </span>{v}</Fragment>
          ))}
        </span>
        <span aria-hidden="true" className="text-gray-400">▾</span>
      </button>
      {foglioAperto && (
        // Come il dettaglio in App: se il chunk non arriva (offline, nuova pubblicazione) l'errore
        // resta qui, la riga resta, e il riquadro dell'errore offre «Ricarica» (React non ritenta un lazy fallito).
        <ErrorBoundary>
          <Suspense fallback={null}>
            <FoglioCondizioni valori={valori} onChiudi={() => setFoglioAperto(false)}
              azioni={{ toggleTrickRoom, toggleDoubleTarget, setTerrain, setWeather }} />
          </Suspense>
        </ErrorBoundary>
      )}
    </div>
  )
}