// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useEffect, useRef, useState } from 'react'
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
 * `anteprima(chiave)`: con questa, un clic su una voce la evidenzia e mostra l'anteprima col pulsante `scegliEtichetta`; si sceglie solo da lì.
 * `apertoIniziale`: solo per i test SSR, che non possono cliccare: rendono il
 * popup già aperto per leggerne le voci.
 */
export default function ScegliChip({ icona, nome, valore, opzioni = [], selezionato, onScegli, filtra, suggerimento, extra, apertoIniziale = false, compatto = false, avviso = null, destra = null, piede = null, anteprima = null, scegliEtichetta = '' }) {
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
  const voci = filtra ? filtra(query) : opzioni

  return (
    <div ref={rif} className="relative min-w-0">
      <Chip icona={icona} nome={nome} valore={valore} aperto={aperto} extra={extra} compatto={compatto} iconaNascosta={!!avviso} onClick={() => setAperto(!aperto)} />
      {avviso && <span className={`absolute top-1/2 left-3 -translate-y-1/2`}>{avviso}</span>}
      {destra && <span className="absolute top-0 right-0">{destra}</span>}
      <Popup aperto={aperto} onChiudi={chiudi} nome={nome}>
        {filtra && (
          <input
            className="mb-2 w-full rounded bg-gray-800 px-2 py-1 text-xs text-white outline-none"
            aria-label={suggerimento}
            placeholder={suggerimento}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        )}
        <div role="listbox" aria-label={nome}>
          {voci.map((o) => o.intestazione ? (
            <div key={`g:${o.intestazione}`} role="presentation" className="px-2 pt-2 pb-1 text-[11px] font-semibold text-amber-300">{o.intestazione}</div>
          ) : (
            <button
              key={o.chiave}
              type="button"
              role="option"
              aria-selected={o.chiave === (anteprima ? (evidenziata ?? selezionato) : selezionato)}
              data-valore={o.chiave}
              onClick={() => { if (anteprima) setEvidenziata(o.chiave); else { onScegli(o.chiave); chiudi() } }}
              className={`block w-full rounded px-2 py-2 text-left text-xs capitalize hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-teal-400 ${o.chiave === selezionato ? 'text-teal-300' : 'text-gray-200'}`}
            >
              {o.etichetta}
            </button>
          ))}
        </div>
        {anteprima && evidenziata && (
          <div className="mt-2 flex items-center gap-2 border-t border-gray-700 pt-2 text-xs">
            <div className="min-w-0 flex-1">{anteprima(evidenziata)}</div>
            <button
              type="button"
              onClick={() => { onScegli(evidenziata); chiudi() }}
              className="h-9 shrink-0 rounded-full bg-teal-500 px-4 font-semibold text-gray-900 hover:bg-teal-400 focus-visible:outline-2 focus-visible:outline-white"
            >
              {scegliEtichetta}
            </button>
          </div>
        )}
        {piede && <div className="mt-2 border-t border-gray-700 pt-2">{piede}</div>}
      </Popup>
    </div>
  )
}
