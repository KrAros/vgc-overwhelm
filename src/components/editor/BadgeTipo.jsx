// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useLayoutEffect, useRef } from 'react'

/**
 * Rimpicciolisce il testo con `transform: scale`, non con font-size: un
 * «dimensione minima del carattere» del browser rialza i px ma non la scala.
 * La larghezza dipende dal font dell'utente, quindi si misura qui.
 */
function useScala(dipende, margine) {
  const cassa = useRef(null)
  const testo = useRef(null)
  useLayoutEffect(() => {
    const adatta = () => {
      const c = cassa.current, s = testo.current
      if (!c || !s) return
      s.style.transform = ''
      s.style.transform = `scale(${Math.min(1, (c.clientWidth - margine) / s.offsetWidth)})`
    }
    adatta()
    document.fonts?.ready.then(adatta)
  }, [dipende]) // eslint-disable-line react-hooks/exhaustive-deps -- `margine` è una costante di chi chiama
  return [cassa, testo]
}

/**
 * Badge del tipo: larghezza 88 px, altezza `h-5` (rem, come prima). Il testo è a 12 px e, se non entra, si riduce con una scala («Coleottero» in italiano).
 */
export default function BadgeTipo({ nome, colore = '', extra = '' }) {
  const [cassa, testo] = useScala(nome, 6)
  return (
    <span ref={cassa} className={`inline-flex h-5 w-[88px] shrink-0 items-center justify-center rounded text-xs font-semibold uppercase ${colore} ${extra}`}>
      <span ref={testo} className="inline-block whitespace-nowrap">{nome}</span>
    </span>
  )
}

/** Titolo della scheda mossa, su una riga: se il nome è lungo («Fangobomba») si rimpicciolisce per entrare. */
export function TestoAdattato({ testo: nome }) {
  const [cassa, testo] = useScala(nome, 0)
  return (
    <b ref={cassa} className="min-w-0 flex-1 overflow-hidden text-lg font-semibold capitalize">
      <span ref={testo} className="inline-block origin-left whitespace-nowrap">{nome}</span>
    </b>
  )
}
