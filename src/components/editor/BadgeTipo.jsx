// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useLayoutEffect, useRef } from 'react'

/**
 * Badge del tipo: larghezza 88 px, altezza `h-5` (rem, come prima). Il testo è a 12 px e, se non entra, si riduce con una scala («Coleottero» in italiano), qualunque sia
 * il carattere del sistema: una misura sola non basta, la larghezza dipende
 * dal font dell'utente.
 */
export default function BadgeTipo({ nome, colore = '', extra = '' }) {
  const cassa = useRef(null)
  const testo = useRef(null)
  useLayoutEffect(() => {
    // Il testo si rimpicciolisce con `transform: scale`, non con font-size: un
    // «dimensione minima del carattere» del browser rialza i px ma non la scala.
    const adatta = () => {
      const c = cassa.current, s = testo.current
      if (!c || !s) return
      s.style.transform = ''
      s.style.transform = `scale(${Math.min(1, (c.clientWidth - 6) / s.offsetWidth)})`
    }
    adatta()
    document.fonts?.ready.then(adatta)
  }, [nome])
  return (
    <span ref={cassa} className={`inline-flex h-5 w-[88px] shrink-0 items-center justify-center rounded text-xs font-semibold uppercase ${colore} ${extra}`}>
      <span ref={testo} className="inline-block whitespace-nowrap">{nome}</span>
    </span>
  )
}
