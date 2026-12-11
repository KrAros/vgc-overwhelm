// La riga della mossa nell'editor deve dire lo stesso tipo che usa il motore.
import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import '../i18n.js'
import { MoveSearch } from '../components/editor/SearchSelects.jsx'

const tipo = (mossa, abilita) => renderToStaticMarkup(
  <MoveSearch value={mossa} onChange={() => {}} placeholder="" ability={abilita} />,
).replace(/<[^>]+>/g, ' ').trim().split(/\s+/).at(-1)

describe('il tipo mostrato segue l’abilità', () => {
  it.each([
    ['hyper voice',  'liquid voice', 'Water'],
    ['moonblast',    'liquid voice', 'Fairy'],
    ['hyper voice',  'pixilate',     'Fairy'],
    ['flamethrower', 'normalize',    'Normal'],
    ['weather ball', 'pixilate',     'Normal'],
  ])('%s con %s è %s', (mossa, abilita, atteso) => {
    expect(tipo(mossa, abilita)).toBe(atteso)
  })
})

describe('anche la scheda nel popup mosse', () => {
  it('Granvoce con Idrovoce è Water, non Normal', () => {
    const testo = renderToStaticMarkup(
      <MoveSearch value="hyper voice" onChange={() => {}} placeholder="" ability="liquid voice" apertoIniziale />,
    ).replace(/<[^>]+>/g, ' ')
    expect(testo).toMatch(/Accuracy/)
    expect(testo).not.toMatch(/Normal/)
  })
})

describe('Palla Clima con Megasole è Fuoco 100 senza meteo', () => {
  it.each([['mega sol', '100 Fire'], ['overgrow', '50 Normal']])('con %s: %s', (a, atteso) => {
    const testo = renderToStaticMarkup(
      <MoveSearch value="weather ball" onChange={() => {}} placeholder="" ability={a}
        slot={{ key: 'meganium-mega', ability: a, moves: ['weather ball'] }} />,
    ).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    expect(testo.endsWith(atteso), testo).toBe(true)
  })
})
