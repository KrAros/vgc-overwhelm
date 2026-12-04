// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * Logica pura della tastiera dei popup. Sta fuori dal componente perché i test
 * dell'editor sono SSR (niente DOM): qui si prova senza.
 */

/** Frecce, Home, End dentro una lista di `n` voci. Restituisce il nuovo indice,
 *  o `null` se il tasto non è il suo. Parte da -1 quando nessuna voce è attiva. */
export function indiceFrecce(tasto, corrente, n) {
  if (n <= 0) return null
  if (tasto === 'Home') return 0
  if (tasto === 'End') return n - 1
  if (tasto === 'ArrowDown') return corrente < 0 ? 0 : Math.min(corrente + 1, n - 1)
  if (tasto === 'ArrowUp') return corrente < 0 ? n - 1 : Math.max(corrente - 1, 0)
  return null
}

/** Tab dentro il popup: a fine giro si torna all'inizio, e viceversa con Maiusc.
 *  Restituisce 'primo' | 'ultimo' (dove spostare il focus) o `null` (lascia fare
 *  al browser). `indice`/`n` contano gli elementi focalizzabili del popup. */
export function trappolaTab(maiusc, indice, n) {
  if (n <= 0) return null
  if (!maiusc && indice >= n - 1) return 'primo'
  if (maiusc && indice <= 0) return 'ultimo'
  return null
}
