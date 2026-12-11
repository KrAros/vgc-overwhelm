// SPDX-License-Identifier: AGPL-3.0-or-later
import movesData from '../data/moves.json'
import { buildField } from './battleState.js'
import { velocitaContro } from '../utils/speedOrder.js'

export const chiaveVoce = (v) => `${v.ri}.${v.ci}.${v.dir}`

/**
 * Chi dei due attaccanti del cumulativo colpisce per primo: 0, 1, o null a parità.
 * Stessa regola del fulmine in matrice (priorità, velocità, Distortozona), ma i due
 * sono compagni: ognuno si prepara contro il difensore, non l'uno contro l'altro.
 */
export function ordineCumulativo(voci, mosse, campo) {
  const [p0, p1] = mosse.map((m) => movesData[m]?.priority ?? 0)
  if (p0 !== p1) return p0 > p1 ? 0 : 1

  const field = buildField(campo, voci[0].dir)
  const vento = voci[0].dir === 't2' ? field.tailwindT2 : field.tailwindT1
  const [s0, s1] = voci.map((v) => velocitaContro(v.atk, v.def, field.weather, vento, field.terrain))
  if (s0 === s1) return null
  return (field.trickRoom ? s0 < s1 : s0 > s1) ? 0 : 1
}
