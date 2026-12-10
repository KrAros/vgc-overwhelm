// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * I dodici modificatori di squadra, raggruppati per il LATO da cui li legge
 * `buildField` (battleState.js): «attacca» si legge dal lato di chi attacca,
 * «difende» dal lato opposto, Tailwind solo dall'indicatore ⚡. Le abilità
 * dell'alleato stanno insieme anche se Friend Guard si legge dal lato che
 * difende e Flower Gift da entrambi: per chi le usa sono «il compagno accanto».
 *
 * Le chiavi sono i campi dello store passati a `toggleModifier`.
 *
 * Le cinque dell'alleato nel riferimento sono campi del terreno
 * (`field.isBattery`, `isPowerSpot`, …), non abilità di chi attacca o subisce.
 * Quattro su cinque oggi non hanno un compagno legale nel dex di Champions:
 * restano per decisione di Simone, e `caselleAlleato.test.js` registra quali.
 * Protect è una mossa del difensore e conta solo contro Unseen Fist e
 * Piercing Drill (calcEngine.js, `bucaProtect`).
 */
export const GRUPPI_MODIFICATORI = [
  { id: 'attacca',  mods: ['helpingHand', 'crit'] },
  { id: 'difende',  mods: ['reflect', 'lightScreen', 'auroraVeil', 'protect'] },
  { id: 'velocita', mods: ['tailwind'] },
  { id: 'alleato',  mods: ['friendGuard', 'battery', 'powerSpot', 'steelySpirit', 'flowerGift'], chiuso: true },
]

/** Da dove prende il nome ogni modificatore: la fonte unica dei nomi tradotti. */
export const NOME_MODIFICATORE = {
  helpingHand: 'moves.helping hand',
  crit: 'ui.crit',
  reflect: 'moves.reflect',
  lightScreen: 'moves.light screen',
  auroraVeil: 'moves.aurora veil',
  protect: 'moves.protect',
  tailwind: 'moves.tailwind',
  friendGuard: 'abilities.friend-guard',
  battery: 'abilities.battery',
  powerSpot: 'abilities.power-spot',
  steelySpirit: 'abilities.steely-spirit',
  flowerGift: 'abilities.flower-gift',
}

/** Le chiavi attive su un lato, nell'ordine dei gruppi. */
export function attiviDelLato(valori, lato) {
  return GRUPPI_MODIFICATORI.flatMap(g => g.mods).filter(k => valori[k]?.[lato])
}

/** Un gruppo chiuso di partenza si apre da solo se una delle sue è attiva. */
export function gruppoAperto(gruppo, attivi) {
  return !gruppo.chiuso || gruppo.mods.some(k => attivi.includes(k))
}
