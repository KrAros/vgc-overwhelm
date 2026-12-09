// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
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
export default function Popup({ aperto, onChiudi, nome, titolo = null, children, sopra = false, destra = false, larghezza = 440 }) {
  const rif = useRef(null)
  const { t } = useTranslation()
  const [pos, setPos] = useState({})

  // Da 700 px il popup si ancora al gruppo `[data-ancora]` più vicino (la riga
  // dei chip, la griglia delle mosse, la riga dei PS) o, senza, al suo chip:
  // stessa posizione e larghezza min(larghezza, ancora) del mockup.
  useLayoutEffect(() => {
    if (!aperto) return
    const p = rif.current.parentElement
    const a = p.closest('[data-ancora]') ?? p
    const pr = p.getBoundingClientRect()
    const ar = a.getBoundingClientRect()
    const w = Math.min(larghezza, ar.width, window.innerWidth - 16)
    let sx = destra ? ar.right - w : ar.left
    sx = Math.max(8, Math.min(sx, window.innerWidth - 8 - w))
    setPos({ '--pl': `${sx - pr.left}px`, '--pw': `${w}px`, '--pt': `${ar.bottom - pr.top + 6}px`, '--pb': `${pr.bottom - ar.top + 6}px` })
  }, [aperto, destra, larghezza])

  useEffect(() => {
    if (!aperto) return
    const prima = document.activeElement
    const dentro = () => [...rif.current.querySelectorAll(FOCALIZZABILI)]
    const iniziale = rif.current.querySelector('input:not([disabled])') ?? rif.current.querySelector('[role="option"][aria-selected="true"]') ??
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
      <div aria-hidden="true" onClick={onChiudi} className="fixed inset-0 z-40 bg-[#000a] min-[700px]:hidden" />
      <div
        ref={rif}
        role="dialog"
        aria-label={nome}
        tabIndex={-1}
        style={pos}
        onKeyDown={sulTasto}
        className={`fixed inset-x-0 bottom-0 z-50 text-sm leading-[1.4] text-gray-200 max-h-[70vh] overflow-y-auto overflow-x-hidden rounded-t-2xl border border-[#2b3858] bg-[#0f1729] px-2 pt-2 pb-4 min-[700px]:absolute min-[700px]:inset-x-auto ${sopra ? 'min-[700px]:top-auto min-[700px]:bottom-[var(--pb)]' : 'min-[700px]:bottom-auto min-[700px]:top-[var(--pt)]'} min-[700px]:left-[var(--pl)] min-[700px]:w-[var(--pw)] min-[700px]:rounded-xl min-[700px]:p-1.5 min-[700px]:shadow-[0_12px_32px_#000a]`}
      >
        <h2 className="mx-2.5 my-1.5 max-[699px]:mx-1.5 max-[699px]:my-1 flex items-center justify-between text-xs leading-[1.4] font-semibold tracking-wider text-gray-400 uppercase">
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
