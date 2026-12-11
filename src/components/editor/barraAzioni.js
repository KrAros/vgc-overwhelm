// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/** Aspetto condiviso fra la barra dello slot e le azioni del team. */
export const ICONE = {
  esporta: 'M12 3v12m0-12l-4 4m4-4l4 4M5 15v3a3 3 0 003 3h8a3 3 0 003-3v-3',
  importa: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4',
  salva: 'M5 3h11l5 5v11a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM7 3v5h8V3M7 21v-7h10v7',
  appunti: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
  libreria: 'M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4',
  cestino: 'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
}

// Bottone senza bordo con icona e testo; il colore lo aggiunge chi lo usa.
export const AZIONE_CON_TESTO = 'flex h-11 items-center gap-2 rounded-lg px-3 text-xs transition focus-visible:outline-2 focus-visible:outline-gray-100'

// I bottoni in fondo ai pannelli (salva, importa): stessa misura ovunque.
const bottoneForm = 'h-9 max-[721px]:h-11 w-28 max-[721px]:flex-1 rounded-lg border text-xs'
export const bottoneAnnulla = `${bottoneForm} border-line text-gray-400 hover:bg-gray-700 hover:text-gray-100`
export const bottonePrincipale = `${bottoneForm} border-brace/50 bg-brace/15 text-brace hover:bg-brace/25`
