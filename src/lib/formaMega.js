// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { ITEM_EFFECTS } from '../data/itemEffects.js'
import { abilitaPerSpecie } from './abilitaSpecie.js'

const MEGA = /-mega(-[xyz])?$/

// La Mega di Floette viene dal Fiore Eterno; la Meowsticite vale per entrambi i sessi.
const basiDi = (mega) =>
  mega === 'floette-mega' ? ['floette-eternal']
    : mega === 'meowstic-mega' ? ['meowstic', 'meowstic-f']
      : [mega.replace(MEGA, '')]

const pietraDi = (mega) => Object.keys(ITEM_EFFECTS).find(k => ITEM_EFFECTS[k].megaStone === mega) ?? null

/**
 * Cosa cambia nello slot passando base ↔ Mega; `null` se il passaggio non c'è.
 * `formaPrec` ricorda specie e abilità lasciate, per ritrovarle al ritorno.
 */
export function cambioForma(slot) {
  const { key, item, ability, formaPrec } = slot ?? {}
  if (!key) return null

  let verso, strumento = item
  if (MEGA.test(key)) {
    const basi = basiDi(key)
    verso = basi.includes(formaPrec?.key) ? formaPrec.key : basi[0]
    // Senza strumento il bottone sparirebbe da base: si mette la sua pietra.
    strumento = item || pietraDi(key)
  } else {
    verso = ITEM_EFFECTS[String(item || '').toLowerCase()]?.megaStone
    if (!verso || !basiDi(verso).includes(key)) return null
  }

  return {
    key: verso,
    item: strumento,
    ability: abilitaPerSpecie(verso, formaPrec?.ability ?? ability),
    formaPrec: { key, ability },
  }
}
