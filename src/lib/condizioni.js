// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * Le condizioni di battaglia di TopBar (S3, Task 7): le scelte di campo e
 * meteo, condivise dai chip desktop e dal foglio del telefono, e la logica
 * pura del foglio. Sta qui perché i test sono SSR, senza DOM.
 */

import { normalizeAbilityKey } from '../data/abilityEffects.js'

// Chip uniformi (S4): campo e meteo non hanno più un colore proprio, conta solo la chiave.
export const FIELDS = ['grassy', 'electric', 'misty', 'psychic'].map(key => ({ key }))

export const WEATHERS = ['sun', 'rain', 'sand', 'snow'].map(key => ({ key }))

const METEO_DA_ABILITA = {
  'drizzle': 'rain', 'primordial-sea': 'heavy rain', 'drought': 'sun', 'desolate-land': 'harsh sunshine',
  'sand-stream': 'sand', 'snow-warning': 'snow', 'orichalcum-pulse': 'sun',
}
const CAMPO_DA_ABILITA = {
  'grassy-surge': 'grassy', 'electric-surge': 'electric', 'misty-surge': 'misty', 'psychic-surge': 'psychic',
  'hadron-engine': 'electric',
}

/** Meteo e terreno che le due abilità accendono entrando in campo; a pari titolo vince chi attacca. */
export function campoAutomatico(atkAbility, defAbility) {
  const [a, d] = [atkAbility, defAbility].map(normalizeAbilityKey)
  return {
    weather: METEO_DA_ABILITA[a] || METEO_DA_ABILITA[d] || null,
    terrain: CAMPO_DA_ABILITA[a] || CAMPO_DA_ABILITA[d] || null,
  }
}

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
