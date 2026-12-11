// Aura Guard (Mega Lucario Z, solo Champions): metà danno dalle mosse a contatto.
// Il riferimento NCP non la conosce: la fonte è l'annuncio ufficiale.
import { describe, it, expect } from 'vitest'
import { calculateDamage } from '../calcEngine.js'

const SP = [0, 0, 0, 0, 0, 0]
const massimo = (move, defAbility, atkAbility = null) => calculateDamage({
  attacker: { atkPokemon: 'incineroar', atkSPs: SP, atkNature: null, atkAbility, atkItem: null, level: 50 },
  defender: { defPokemon: 'lucario-mega-z', defSPs: SP, defNature: null, defAbility, defItem: null, defBoost: 0, spDefBoost: 0, defAbilityFlags: {} },
  move, field: {}, debug: false,
}).maxDmg

describe('Aura Guard', () => {
  it('dimezza una mossa a contatto', () => {
    const senza = massimo('flare blitz', null)
    expect(Math.abs(massimo('flare blitz', 'aura-guard') - senza / 2)).toBeLessThanOrEqual(1)
  })
  it('non tocca una mossa senza contatto', () => {
    expect(massimo('flamethrower', 'aura-guard')).toBe(massimo('flamethrower', null))
  })
  it('Rompiforma la ignora, come le altre abilità difensive', () => {
    expect(massimo('flare blitz', 'aura-guard', 'mold-breaker')).toBe(massimo('flare blitz', null))
  })
})
