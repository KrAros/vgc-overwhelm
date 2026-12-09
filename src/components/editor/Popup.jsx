// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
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
export default function Popup({ aperto, onChiudi, nome, titolo = null, children, sopra = false }) {
  const rif = useRef(null)
  const { t } = useTranslation()
  const [aDestra, setADestra] = useState(false)

  useEffect(() => {
    if (!aperto) return
    // Chip nella metà destra: il popup si allinea a destra, così non sborda.
    const r = rif.current.parentElement.getBoundingClientRect()
    setADestra(r.left + r.width / 2 > window.innerWidth / 2)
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
    <>
      <div aria-hidden="true" onClick={onChiudi} className="fixed inset-0 z-40 bg-black/65 min-[700px]:hidden" />
      <div
        ref={rif}
        role="dialog"
        aria-label={nome}
        tabIndex={-1}
        onKeyDown={sulTasto}
        className={`fixed inset-x-0 bottom-0 z-50 max-h-[70vh] overflow-y-auto rounded-t-2xl border border-[#2b3858] bg-[#0f1729] px-2 pt-2 pb-4 min-[700px]:absolute min-[700px]:inset-x-auto ${sopra ? 'min-[700px]:bottom-full min-[700px]:top-auto min-[700px]:mb-1.5' : 'min-[700px]:bottom-auto min-[700px]:top-full min-[700px]:mt-1.5'} min-[700px]:w-[360px] min-[700px]:min-w-full min-[700px]:max-w-[calc(100vw-32px)] min-[700px]:rounded-xl min-[700px]:p-1.5 min-[700px]:shadow-[0_12px_32px_#000a] ${aDestra ? 'min-[700px]:right-0' : 'min-[700px]:left-0'}`}
      >
        <h2 className="mx-2.5 my-1.5 flex items-center justify-between text-xs font-semibold tracking-wider text-gray-400 uppercase">
          <span>{titolo ?? nome}</span>
          <button type="button" aria-label={t('ui.close')} onClick={onChiudi} className="-my-2 grid size-11 place-items-center rounded-lg text-gray-400 focus-visible:outline-2 focus-visible:outline-teal-400 min-[700px]:hidden">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </h2>
        {children}
      </div>
    </>
  )
}
