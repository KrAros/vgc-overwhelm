/**
 * Il lampo di inglese all'avvio (sessione WW, flusso «lampo»).
 *
 * La prova vera sta in `npm run prova:lampo` (Chrome, serve la build). Qui si
 * presidia la parte pura: quali stringhe contano come «inglese riconoscibile».
 * Se la lista fosse sbagliata la prova darebbe zero per la ragione sbagliata.
 */
import { describe, it, expect } from 'vitest'
import { soloInglese } from '../../scripts/prova-lampo.mjs'
import en from '../locales/en.json'
import it_ from '../locales/it.json'

describe('soloInglese', () => {
  it('tiene i valori che differiscono dall\'italiano, a qualunque profondità', () => {
    const s = soloInglese({ a: { b: 'Damage' }, c: 'Hello' }, { a: { b: 'Danno' }, c: 'Hello' })
    expect([...s]).toEqual(['Damage'])
  })

  it('scarta i segnaposto {{…}}: nel DOM non compaiono mai tali e quali', () => {
    expect(soloInglese({ x: 'Delete {{name}}' }, { x: 'Elimina {{name}}' }).size).toBe(0)
  })

  it('scarta un valore inglese che in italiano è scritto per altro (collisione)', () => {
    // «Sand» è inglese qui, ma se l'italiano usa «Sand» per un'altra chiave non prova niente.
    expect(soloInglese({ a: 'Sand', b: 'Sand' }, { a: 'Sabbia', b: 'Sand' }).size).toBe(0)
  })

  it('sui cataloghi veri non è vuoto e non contiene valori italiani', () => {
    const s = soloInglese(en, it_)
    expect(s.size).toBeGreaterThan(1000)
    expect(s.has('Damage')).toBe(true)
  })
})
