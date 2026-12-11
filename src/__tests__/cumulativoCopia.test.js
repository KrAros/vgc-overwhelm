// SPDX-License-Identifier: AGPL-3.0-or-later
/** Il cumulativo: una riga sola per «Copia», e la Baccacedro fra un colpo e l'altro. */
import { describe, it, expect } from 'vitest'
import { koCombinato } from '../lib/damage.js'
import { buildSmogonCumulativo } from '../utils/smogonString.js'
import { emptyPokemon } from '../store/useCalcStore.js'

const fisso = (...colpi) => ({ rolls: [colpi[0]], colpi: colpi.length, minDmg: colpi[0] * colpi.length, maxDmg: colpi[0] * colpi.length })

describe('koCombinato', () => {
  it('la bacca cura fra il primo e il secondo colpo (senza, è KO)', () => {
    const due = [fisso(60), fisso(50)]
    expect(koCombinato(due, { ps: 100, max: 100 })).toBe(1)
    expect(koCombinato(due, { ps: 100, max: 100, bacca: true })).toBe(0)
  })

  it('una mossa multi-colpo conta tutti i suoi colpi, non uno', () => {
    expect(koCombinato([fisso(20, 20, 20), fisso(40)], { ps: 100, max: 100 })).toBe(1)
    expect(koCombinato([fisso(20), fisso(40)], { ps: 100, max: 100 })).toBe(0)
  })
})

describe('buildSmogonCumulativo', () => {
  const slot = (key) => ({ ...emptyPokemon(), key })
  const voci = (m1, m2) => [
    { atk: slot('primarina'), move: m1, result: {}, field: {} },
    { atk: slot('rillaboom'), move: m2, result: {}, field: {} },
  ]
  const tot = { minSum: 336, maxSum: 399, minPct: 168.8, maxPct: 200.5, prob: 1 }

  it('una riga: i due attaccanti, un difensore, il danno sommato', () => {
    expect(buildSmogonCumulativo(voci('moonblast', 'wood hammer'), slot('basculegion-m'), tot)).toBe(
      '0 SpA Primarina Moonblast && 0 Atk Rillaboom Wood Hammer vs. 0 HP / 0 SpD / 0 Def Basculegion: 336-399 (168.8 - 200.5%) -- guaranteed OHKO')
  })

  it('due attacchi della stessa categoria: una difesa sola; KO possibile e impossibile', () => {
    const riga = (extra) => buildSmogonCumulativo(voci('wood hammer', 'wood hammer'), slot('basculegion-m'), { ...tot, ...extra })
    expect(riga({ prob: 0.047 })).toContain('vs. 0 HP / 0 Def Basculegion')
    expect(riga({ prob: 0.047, conBacca: true })).toMatch(/-- 4\.7% chance to OHKO after Sitrus Berry recovery$/)
    expect(riga({ prob: 0 })).toMatch(/200\.5%\)$/)
  })
})
