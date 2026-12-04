// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * Pulsante di scelta: icona a tratto, valore, e la freccia solo quando la riga è impilata
 * (3 colonne tra 700 e 1023 px e da 1280: le due squadre affiancate da 1024 hanno
 * una scheda stretta, e lì la riga resta impilata — vedi SlotEditor).
 * Apre un `Popup`: per questo ha `aria-haspopup` e `aria-expanded`.
 * `valoreNodo`: versione colorata del valore (la natura); il nome accessibile resta il testo `valore`.
 * `frecciaSempre`: la freccia c'è a ogni larghezza (le mosse, che non hanno la X).
 * `nome` è il nome accessibile («Natura»): il valore da solo non dice di cosa.
 */
export default function Chip({ icona, valore, nome, aperto = false, onClick, extra = '', compatto = false, iconaNascosta = false, valoreNodo = null, frecciaSempre = false }) {
  return (
    <button
      type="button"
      aria-haspopup="listbox"
      aria-expanded={aperto}
      aria-label={valore === nome ? nome : `${nome}: ${valore}`}
      onClick={onClick}
      className={`flex h-9 w-full min-w-0 items-center gap-2 rounded-full bg-gray-800 px-3 text-left text-xs text-white hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-teal-400 ${extra}`}
    >
      <span className={`shrink-0 text-teal-400 ${iconaNascosta ? 'invisible' : ''}`} aria-hidden="true">{icona}</span>
      <span className={`min-w-0 ${valoreNodo ? 'flex gap-1 whitespace-nowrap' : 'truncate'} ${valore === String(valore).toLowerCase() ? 'capitalize' : ''} ${compatto ? 'hidden min-[700px]:block' : ''}`} data-valore-chip>{valoreNodo ?? valore}</span>
      <svg className={`ml-auto shrink-0 ${compatto ? 'hidden ' : ''}${frecciaSempre ? '' : 'min-[700px]:max-[1023px]:hidden min-[1280px]:hidden'}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
    </button>
  )
}
