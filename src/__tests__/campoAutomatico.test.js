// Aprendo una cella, meteo e terreno li accende l'abilità di chi è in campo.
import { describe, it, expect } from 'vitest'
import { campoAutomatico } from '../lib/condizioni.js'

describe('campoAutomatico', () => {
  it.each([
    ['grassy surge', null, 'grassy'], ['electric surge', null, 'electric'],
    ['misty surge', null, 'misty'], ['psychic surge', null, 'psychic'],
    ['hadron engine', null, 'electric'], [null, 'grassy-surge', 'grassy'],
  ])('terreno: %s / %s → %s', (a, d, atteso) => {
    expect(campoAutomatico(a, d).terrain).toBe(atteso)
  })
  it.each([['drought', 'sun'], ['Drizzle', 'rain'], ['orichalcum pulse', 'sun']])('meteo: %s → %s', (a, atteso) => {
    expect(campoAutomatico(a, null).weather).toBe(atteso)
  })
  it('senza abilità del genere non tocca niente', () => {
    expect(campoAutomatico('intimidate', undefined)).toEqual({ weather: null, terrain: null })
  })
})
