// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useRef } from 'react'
import useTrappolaFocus from '../hooks/useTrappolaFocus.js'

/**
 * Finestra centrata: sfondo scuro opaco (niente sfocatura), `role="dialog"`,
 * Esc chiude, Tab resta dentro, il clic sullo sfondo chiude, alla chiusura il
 * focus torna a ciò che l'ha aperta. Il focus parte sul primo elemento con
 * `data-autofocus`, altrimenti sul primo focalizzabile (nella conferma
 * distruttiva è «Annulla»).
 *
 * `inBasso`: sul telefono sta in fondo allo schermo, a portata di pollice.
 *
 * Va montata solo quando è aperta: il focus si prende al montaggio.
 */
export default function FinestraModale({ nome, onChiudi, larghezza = 'max-w-lg', inBasso = false, children }) {
  const rif = useRef(null)
  // Chiude solo se il clic è iniziato E finito sullo sfondo: selezionare testo in un campo e rilasciare fuori non deve chiudere.
  const daSfondo = useRef(false)

  const sulTasto = useTrappolaFocus(rif, onChiudi)

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/70 ${inBasso ? 'max-[721px]:items-end max-[721px]:pb-3' : ''}`}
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
        className={`bg-gray-900 border border-line rounded-xl shadow-2xl w-full ${larghezza} mx-3 max-h-[85vh] flex flex-col`}
      >
        {children}
      </div>
    </div>
  )
}
