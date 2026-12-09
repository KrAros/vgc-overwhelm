// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Chip from './Chip.jsx'
import Popup from './Popup.jsx'

/**
 * Chip che apre un elenco di voci. Sostituisce un <select> o una ricerca.
 *
 * `opzioni`: [{ chiave, etichetta }]. `filtra(query)`: se c'è, nel popup compare
 * un campo di ricerca e l'elenco è quello restituito (vuoto = solo il
 * suggerimento). `valore` è il testo da mostrare: lo calcola chi chiama dal
 * valore del negozio, NON dall'elenco — un valore che l'elenco non contiene
 * (abilità fuori lista dopo un import) deve restare visibile com'è.
 * `extra`: classi del Chip (spazio per la X dello strumento).
 * Una voce `{ intestazione }` (senza `chiave`) è il titolo di un gruppo.
 * `avviso`: segnale ambra al posto dell'icona del chip. Sta FUORI dal bottone, come la X
 * dello strumento: dentro un <button> i figli perdono il proprio ruolo e il
 * nome accessibile non lo leggerebbe nessuno. `destra`: controllo a destra del chip (la levetta dell'abilità), fuori dal bottone per lo stesso motivo. `piede`: testo in fondo al popup.
 * `compatto`: sotto 700 px mostra solo l'icona (il nome accessibile resta intero).
 * `anteprima(chiave)`: con questa, un clic su una voce la evidenzia (resta solo lei nell'elenco; un altro clic su di lei o una nuova ricerca riapre l'elenco) e mostra l'anteprima col pulsante `scegliEtichetta`; si sceglie solo da lì.
 * `svuota`: etichetta del pulsante in fondo al popup che chiama `onScegli(null)` (la mossa non ha la X sul chip).
 * `valoreNodo`/`frecciaSempre`: vanno al Chip. Una voce può avere `etichetta` a nodo (natura colorata).
 * `titolo`: intestazione del popup se diversa dal nome accessibile (lo stato: «Stato»). `tagMasc`: il tag della voce scelta al maschile.
 * `elencoLibero`: l'elenco non scorre da solo (lo stato, 6 voci: il popup scorre al massimo a 70vh).
 * `popupDestra`: il popup si allinea al bordo destro dell'ancora (lo stato); `larghezza`: massimo in px del popup (il set 320, gli altri 400).
 * `apertoIniziale`: solo per i test SSR, che non possono cliccare: rendono il
 * popup già aperto per leggerne le voci.
 */
export default function ScegliChip({ icona, nome, valore, opzioni = [], selezionato, onScegli, filtra, suggerimento, extra, apertoIniziale = false, compatto = false, avviso = null, destra = null, piede = null, anteprima = null, scegliEtichetta = '', sopra = false, valoreNodo = null, frecciaSempre = false, svuota = '', titolo = null, tagMasc = false, popupDestra = false, larghezza = 440, elencoLibero = false }) {
  const { t } = useTranslation()
  const [aperto, setAperto] = useState(apertoIniziale)
  const [query, setQuery] = useState('')
  const [evidenziata, setEvidenziata] = useState(null)
  const rif = useRef(null)

  // Clic fuori dal chip+popup chiude. Il chip sta dentro `rif`: il suo stesso
  // clic non conta come «fuori», altrimenti chiudere e riaprire si annullano.
  useEffect(() => {
    if (!aperto) return
    const fuori = (e) => { if (!rif.current?.contains(e.target)) setAperto(false) }
    document.addEventListener('pointerdown', fuori)
    return () => document.removeEventListener('pointerdown', fuori)
  }, [aperto])

  const chiudi = () => { setAperto(false); setQuery(''); setEvidenziata(null) }
  const sel = (o) => o.chiave === (anteprima ? (evidenziata ?? selezionato) : selezionato)
  const tutte = filtra ? filtra(query) : opzioni
  // Con l'anteprima, scelta una voce resta solo quella (un nuovo clic o una nuova ricerca riapre l'elenco).
  const voci = anteprima && evidenziata ? tutte.filter((o) => o.chiave === evidenziata) : tutte

  return (
    <div ref={rif} className="relative min-w-0">
      <Chip icona={icona} nome={nome} valore={valore} valoreNodo={valoreNodo} frecciaSempre={frecciaSempre} aperto={aperto} extra={extra} compatto={compatto} iconaNascosta={!!avviso} onClick={() => { if (!aperto && anteprima) setEvidenziata(selezionato || null); setAperto(!aperto) }} />
      {avviso && <span className={`absolute top-1/2 left-3 -translate-y-1/2`}>{avviso}</span>}
      {destra && <span className="absolute top-0 right-0">{destra}</span>}
      <Popup aperto={aperto} onChiudi={chiudi} nome={nome} titolo={titolo} sopra={sopra} destra={popupDestra} larghezza={larghezza}>
      <div className="px-1.5">
        {filtra && (
          <label className="mb-1.5 flex h-10 items-center gap-2 rounded-lg bg-gray-700 px-2.5 text-gray-400 focus-within:outline-2 focus-within:outline-teal-400">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="M20 20l-4-4" /></svg>
          <input
            className="min-w-0 flex-1 bg-transparent text-gray-200 outline-none! placeholder:text-gray-400"
            aria-label={suggerimento}
            placeholder={suggerimento}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setEvidenziata(null) }}
          />
          </label>
        )}
        <div role="listbox" aria-label={nome} className={elencoLibero ? '' : 'max-h-[min(46vh,340px)] overflow-y-auto overflow-x-hidden'}>
          {voci.map((o) => o.intestazione ? (
            <div key={`g:${o.intestazione}`} role="presentation" className="px-2 pt-2 pb-1 text-xs font-semibold text-amber-300">{o.intestazione}</div>
          ) : (
            <button
              key={o.chiave}
              type="button"
              role="option"
              aria-selected={sel(o)}
              data-valore={o.chiave}
              onClick={() => { if (anteprima) setEvidenziata(evidenziata === o.chiave ? null : o.chiave); else { onScegli(o.chiave); chiudi() } }}
              className={`grid min-h-11 w-full grid-cols-[24px_1fr] ${o.descrizione ? 'items-start' : 'items-center'} gap-2.5 rounded-lg border border-transparent px-2.5 py-[9px] text-left text-sm leading-[1.4] text-gray-200 hover:bg-white/6 focus-visible:bg-white/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-400 aria-selected:border-teal-400/55 aria-selected:bg-teal-400/8 before:mt-0.5 before:grid before:size-5 before:place-items-center before:rounded-full before:border-[1.5px] before:border-gray-600 before:text-xs before:font-semibold before:text-transparent before:content-['✓'] aria-selected:before:border-teal-400 aria-selected:before:bg-teal-400 aria-selected:before:text-[#06231f]`}
            >
              <span className="min-w-0">
                <span className="flex min-h-6 flex-wrap items-center gap-x-2">
                  {o.icona && <span className="[&>svg]:block">{o.icona}</span>}
                  <span className="relative top-[0.11em] font-semibold capitalize">{o.etichetta}</span>
                  {o.effetto && <span className="text-[13px] font-normal normal-case">{o.effetto}</span>}
                  {/* Il nome accessibile resta quello della voce: aria-selected dice già «selezionata». */}
                  {sel(o) && <span aria-hidden="true" className="inline-block rounded-full border border-[#2dd4bf66] px-2 text-xs leading-[1.4] font-semibold text-teal-400 normal-case"><span className="relative top-[0.1em]">{t(tagMasc ? 'editor.selected_m' : 'editor.selected')}</span></span>}
                </span>
                {o.descrizione && <span className="mt-0.5 block text-[13px] font-normal text-gray-400 normal-case">{o.descrizione}</span>}
              </span>
            </button>
          ))}
        </div>
        {anteprima && evidenziata && <div className="mt-1.5 text-sm"><div className="min-w-0">{anteprima(evidenziata)}</div></div>}
        {piede && <div className="mt-2 border-t border-gray-700 pt-2">{piede}</div>}
        {(svuota || (anteprima && evidenziata)) && (
          <div className="mt-2.5 mb-1 flex gap-2">
            {svuota && (
              <button
                type="button"
                aria-label={svuota}
                onClick={() => { onScegli(null); chiudi() }}
                className="min-h-10 rounded-full border border-red-400/40 px-4 text-sm font-semibold text-red-400 hover:bg-red-950/50 focus-visible:outline-2 focus-visible:outline-red-300"
              >
                {svuota}
              </button>
            )}
            {anteprima && evidenziata && (
              <button
                type="button"
                onClick={() => { onScegli(evidenziata); chiudi() }}
                className="min-h-10 flex-1 rounded-full bg-teal-400 px-4 text-sm font-semibold text-[#06231f] hover:bg-teal-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {scegliEtichetta}
              </button>
            )}
          </div>
        )}
      </div>
      </Popup>
    </div>
  )
}
