// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

// Le regole del dettaglio della matrice, in funzioni pure: i test girano in node
// senza DOM, quindi `win` (location + history) arriva come argomento.

import { codificaSelezione } from './selezioneUrl.js'

/** Il modo dalla larghezza della finestra in px CSS (la stessa delle media query). */
export function modoDettaglio(larghezza) {
  if (larghezza >= 1181) return 'colonna'
  if (larghezza >= 721) return 'laterale'
  return 'schermo-intero'
}

/** Il pannello laterale si apre dal lato opposto alla metà della matrice dove sta la colonna della cella. */
export const latoPannello = (ci, colonne = 6) => (ci < colonne / 2 ? 'destra' : 'sinistra')

/** `v=1` nell'indirizzo apre la vista piena solo se all'apertura si è su telefono: vale una volta. */
export const chiedeVistaPiena = (vistaPiena, larghezza) =>
  vistaPiena === true && modoDettaglio(larghezza) === 'schermo-intero'

/** La voce già nostra torna a dire «vista piena» dopo che la matrice ha riscritto l'indirizzo. */
export function rimarcaVistaPiena([first, second], win) {
  const { pathname, search } = win.location
  win.history.replaceState({ vistaPiena: true }, '', `${pathname}${search}#${codificaSelezione(first, second, true)}`)
}

/** La voce di cronologia aperta da `apriVistaPiena`. */
export const vistaPienaInStato = (stato) => stato?.vistaPiena === true

/** Vista piena su telefono: UNA voce nuova con `v=1`, così Indietro la chiude restando nel sito. */
export function apriVistaPiena([first, second], win) {
  const { pathname, search } = win.location
  win.history.pushState({ vistaPiena: true }, '', `${pathname}${search}#${codificaSelezione(first, second, true)}`)
}

/**
 * Chiude la vista piena. Se la voce è nostra torna indietro (chiude il popstate) e
 * restituisce false; altrimenti non tocca la cronologia e restituisce true: chiude il chiamante.
 */
export function chiudiVistaPiena(win) {
  if (!vistaPienaInStato(win.history.state)) return true
  win.history.back()
  return false
}

/**
 * Il pannello laterale non è modale: Esc lo chiude solo se il focus sta nel pannello
 * o sulla matrice. Altrove (editor, finestre) quell'Esc appartiene a qualcun altro.
 */
export const escChiudeLaterale = (bersaglio, pannello) =>
  !!(bersaglio && (pannello?.contains(bersaglio) || bersaglio.closest?.('[role="grid"]')))

/**
 * La vista piena sparisce senza Indietro (la finestra si allarga oltre i 720 px):
 * la voce corrente perde `v=1` e il marcatore, così un Indietro successivo non la riapre.
 * La voce resta (togliere una voce non si può): non cresce, e non punta più alla vista piena.
 */
export function lasciaVistaPiena(win) {
  if (!vistaPienaInStato(win.history.state)) return
  const { pathname, search, hash } = win.location
  const p = new URLSearchParams(hash.replace(/^#/, ''))
  p.delete('v')
  const h = p.toString()
  win.history.replaceState(null, '', `${pathname}${search}${h ? `#${h}` : ''}`)
}
