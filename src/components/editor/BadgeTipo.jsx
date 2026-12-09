// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useLayoutEffect, useRef } from 'react'

/**
 * Badge del tipo: larghezza 88 px, altezza `h-5` (rem, come prima). Il testo parte a 12 px (9 px per i nomi lunghi) e scende a
 * mezzo punto per volta finché entra («Coleottero» in italiano), qualunque sia
 * il carattere del sistema: una misura sola non basta, la larghezza dipende
 * dal font dell'utente.
 */
export default function BadgeTipo({ nome, colore = '', extra = '' }) {
  const cassa = useRef(null)
  const testo = useRef(null)
  useLayoutEffect(() => {
    const adatta = () => {
      const c = cassa.current, s = testo.current
      if (!c || !s) return
      let f = nome.length > 9 ? 9 : 12 // i nomi lunghi partono più piccoli
      c.style.fontSize = `${f}px`
      while (s.offsetWidth > c.clientWidth - 6 && f > 7) { f -= 0.5; c.style.fontSize = `${f}px` }
    }
    adatta()
    document.fonts?.ready.then(adatta)
  }, [nome])
  return (
    <span ref={cassa} className={`inline-flex h-5 w-[88px] shrink-0 items-center justify-center rounded text-xs font-semibold uppercase ${colore} ${extra}`}>
      <span ref={testo} className="whitespace-nowrap">{nome}</span>
    </span>
  )
}
