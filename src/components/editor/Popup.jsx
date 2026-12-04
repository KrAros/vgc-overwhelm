// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useEffect, useRef } from 'react'
import { indiceFrecce, trappolaTab } from '../../lib/popupTastiera.js'

// Le voci `role="option"` non sono tappe di Tab: si scorrono con le frecce.
const FOCALIZZABILI = 'button:not([disabled]):not([role="option"]), input:not([disabled]), [tabindex]:not([tabindex="-1"]):not([role="option"])'

/**
 * Popup delle scelte: sotto 700 px è un pannello ancorato al fondo, da 700 px
 * una tendina sotto il suo pulsante (il genitore deve essere `relative`).
 * Esc chiude, Tab resta dentro, le frecce scorrono le voci `role="option"`,
 * alla chiusura il focus torna al pulsante che l'ha aperto.
 *
 * shortcut: nessun clic-fuori per chiudere (lo copre Esc e un pulsante
 * «Chiudi» nel contenuto), da aggiungere se il mockup lo richiede.
 */
export default function Popup({ aperto, onChiudi, nome, children }) {
  const rif = useRef(null)

  useEffect(() => {
    if (!aperto) return
    const prima = document.activeElement
    const dentro = () => [...rif.current.querySelectorAll(FOCALIZZABILI)]
    const iniziale = rif.current.querySelector('[role="option"][aria-selected="true"]') ??
      dentro()[0] ?? rif.current.querySelector('[role="option"]') ?? rif.current
    iniziale.focus()
    return () => prima?.focus?.()
  }, [aperto])

  if (!aperto) return null

  const sulTasto = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); onChiudi(); return }
    const el = [...rif.current.querySelectorAll(FOCALIZZABILI)]
    const i = el.indexOf(document.activeElement)
    if (e.key === 'Tab') {
      const dove = trappolaTab(e.shiftKey, i, el.length)
      if (dove) { e.preventDefault(); el[dove === 'primo' ? 0 : el.length - 1].focus() }
      return
    }
    const opz = [...rif.current.querySelectorAll('[role="option"]')]
    const j = indiceFrecce(e.key, opz.indexOf(document.activeElement), opz.length)
    if (j !== null) { e.preventDefault(); opz[j].focus() }
  }

  return (
    <div
      ref={rif}
      role="dialog"
      aria-label={nome}
      tabIndex={-1}
      onKeyDown={sulTasto}
      className="fixed inset-x-0 bottom-0 z-50 max-h-[70vh] overflow-y-auto rounded-t-xl border border-gray-700 bg-gray-900 p-2 min-[700px]:absolute min-[700px]:inset-x-auto min-[700px]:bottom-auto min-[700px]:top-full min-[700px]:mt-1 min-[700px]:w-full min-[700px]:rounded-lg"
    >
      {children}
    </div>
  )
}
