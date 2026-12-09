// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useEffect, useRef } from 'react'
import { trappolaTab } from '../lib/popupTastiera.js'

const FOCALIZZABILI = 'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Finestra centrata: sfondo scuro opaco (niente sfocatura), `role="dialog"`,
 * Esc chiude, Tab resta dentro, il clic sullo sfondo chiude, alla chiusura il
 * focus torna a ciò che l'ha aperta. Il focus parte sul primo elemento con
 * `data-autofocus`, altrimenti sul primo focalizzabile (nella conferma
 * distruttiva è «Annulla»).
 *
 * Va montata solo quando è aperta: il focus si prende al montaggio.
 */
export default function FinestraModale({ nome, onChiudi, larghezza = 'max-w-lg', children }) {
  const rif = useRef(null)
  // Chiude solo se il clic è iniziato E finito sullo sfondo: selezionare testo in un campo e rilasciare fuori non deve chiudere.
  const daSfondo = useRef(false)

  useEffect(() => {
    const prima = document.activeElement
    const el = rif.current
    ;(el.querySelector('[data-autofocus]') ?? el.querySelector(FOCALIZZABILI) ?? el).focus()
    return () => prima?.focus?.()
  }, [])

  const sulTasto = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); onChiudi(); return }
    if (e.key !== 'Tab') return
    const el = [...rif.current.querySelectorAll(FOCALIZZABILI)]
    const dove = trappolaTab(e.shiftKey, el.indexOf(document.activeElement), el.length)
    if (dove) { e.preventDefault(); el[dove === 'primo' ? 0 : el.length - 1].focus() }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70"
      onMouseDown={e => { daSfondo.current = e.target === e.currentTarget }}
      onClick={e => { if (daSfondo.current && e.target === e.currentTarget) onChiudi() }}
    >
      <div
        ref={rif}
        role="dialog"
        aria-modal="true"
        aria-label={nome}
        tabIndex={-1}
        onKeyDown={sulTasto}
        className={`bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full ${larghezza} mx-3 max-h-[85vh] flex flex-col`}
      >
        {children}
      </div>
    </div>
  )
}
