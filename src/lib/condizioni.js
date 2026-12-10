// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * Le condizioni di battaglia di TopBar (S3, Task 7): le scelte di campo e
 * meteo, condivise dai chip desktop e dal foglio del telefono, e la logica
 * pura del foglio. Sta qui perché i test sono SSR, senza DOM.
 */

export const FIELDS = [
  { key: 'grassy',   color: 'text-green-400  border-green-400',  active: 'bg-green-400  text-gray-900' },
  { key: 'electric', color: 'text-yellow-400 border-yellow-400', active: 'bg-yellow-400 text-gray-900' },
  { key: 'misty',    color: 'text-pink-300   border-pink-300',   active: 'bg-pink-300   text-gray-900' },
  { key: 'psychic',  color: 'text-purple-400 border-purple-400', active: 'bg-purple-400 text-gray-900' },
]

export const WEATHERS = [
  { key: 'sun',  color: 'text-orange-400 border-orange-400', active: 'bg-orange-400 text-gray-900' },
  { key: 'rain', color: 'text-blue-400   border-blue-400',   active: 'bg-blue-400   text-gray-900' },
  { key: 'sand', color: 'text-amber-600  border-amber-600',  active: 'bg-amber-600  text-gray-900' },
  { key: 'snow', color: 'text-sky-200    border-sky-200',    active: 'bg-sky-200    text-gray-900' },
]

/** Le voci della riga del telefono: si nomina solo ciò che è attivo (decisione di Simone), in
 *  quest'ordine: Distortozona, avversari, campo, meteo. Gli avversari ci sono sempre, anche a 2:
 *  è uno dei due stati e cambia i numeri. */
export function vociRiassunto({ trickRoom, doubleTarget, terrain, weather }, t) {
  return [
    trickRoom && t('moves.trick room'),
    t('condizioni.avversari', { count: doubleTarget ? 2 : 1 }),
    terrain && t('ui.' + terrain),
    weather && t('ui.' + weather),
  ].filter(Boolean)
}

/** Frecce, Home, End in un radiogroup di `n` voci: l'indice da scegliere (a giro), o `null`. */
export function radioDopoTasto(tasto, indice, n) {
  if (tasto === 'Home') return 0
  if (tasto === 'End') return n - 1
  if (tasto === 'ArrowRight' || tasto === 'ArrowDown') return (indice + 1) % n
  if (tasto === 'ArrowLeft' || tasto === 'ArrowUp') return (indice - 1 + n) % n
  return null
}

/** La riga e il foglio esistono fino a 720 px (`max-[721px]:` di Tailwind): oltre, il foglio si chiude. */
export const foglioSulTelefono = (larghezza) => larghezza < 721
