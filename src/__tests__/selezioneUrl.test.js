import { describe, it, expect } from 'vitest'
import { codificaSelezione, decodificaSelezione } from '../lib/selezioneUrl'

// matrice 5x3 di celle piene, con una cella vuota in (2,2)
const matrice = Array.from({ length: 5 }, (_, r) =>
  Array.from({ length: 3 }, (_, c) => (r === 2 && c === 2 ? null : { r, c })))

describe('selezioneUrl', () => {
  it('round trip: codifica poi decodifica restituisce la stessa selezione', () => {
    const first = { ri: 4, ci: 1, dir: 't1' }
    const second = { ri: 2, ci: 1, dir: 't1' }
    const testo = codificaSelezione(first, second, true)
    expect(testo).toBe('c=4.1.t1&c2=2.1.t1&v=1')
    expect(decodificaSelezione(testo, matrice)).toEqual({ first, second, vistaPiena: true })
    expect(codificaSelezione(null, null)).toBe('')
  })

  it('cella inesistente (indice fuori matrice o cella null) → null', () => {
    expect(decodificaSelezione('c=9.0.t1', matrice)).toBeNull()
    expect(decodificaSelezione('c=0.7.t1', matrice)).toBeNull()
    expect(decodificaSelezione('c=2.2.t1', matrice)).toBeNull()
  })

  it('c2 con difensore diverso viene scartato, c resta', () => {
    const r = decodificaSelezione('c=4.1.t1&c2=2.0.t1', matrice)
    expect(r.first).toEqual({ ri: 4, ci: 1, dir: 't1' })
    expect(r.second).toBeNull()
    // t2: difensore = riga, quindi stessa riga con ci diverso e' valida, riga diversa no
    expect(decodificaSelezione('c=1.0.t2&c2=1.1.t2', matrice).second).toEqual({ ri: 1, ci: 1, dir: 't2' })
    expect(decodificaSelezione('c=1.0.t2&c2=3.1.t2', matrice).second).toBeNull()
    // direzione diversa: scartata
    expect(decodificaSelezione('c=4.1.t1&c2=2.1.t2', matrice).second).toBeNull()
  })

  it('c2 uguale a c viene scartato', () => {
    const r = decodificaSelezione('c=4.1.t1&c2=4.1.t1', matrice)
    expect(r.first).toEqual({ ri: 4, ci: 1, dir: 't1' })
    expect(r.second).toBeNull()
  })

  it('testo spazzatura ("c=abc", "dettaglio", "") → null senza eccezioni', () => {
    for (const t of ['c=abc', 'dettaglio', '', 'c=1.1.xx', 'c=-1.0.t1', 'c=1.1']) {
      expect(decodificaSelezione(t, matrice)).toBeNull()
    }
    expect(decodificaSelezione('c=0.0.t1', [])).toBeNull()
  })

  it('v=1 → vistaPiena true; assente → false', () => {
    expect(decodificaSelezione('c=0.0.t1&v=1', matrice).vistaPiena).toBe(true)
    expect(decodificaSelezione('c=0.0.t1', matrice).vistaPiena).toBe(false)
    expect(decodificaSelezione('c=0.0.t1&v=0', matrice).vistaPiena).toBe(false)
  })
})
