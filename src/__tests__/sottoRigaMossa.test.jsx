// Il contatore di Omaggio ai KO e il selettore dei colpi stanno SOTTO la loro mossa
// (mockup VV), non in fondo alla griglia: una sola sotto-riga, sotto la prima mossa che la richiede.
import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import useCalcStore from '../store/useCalcStore'
import PokemonPanel from '../components/editor/SlotEditor.jsx'

beforeAll(() => caricaLingua('it'))
const iniziale = useCalcStore.getInitialState()
const copia = { ...iniziale }
afterEach(() => Object.assign(iniziale, copia))

// Le celle della griglia mosse: una per mossa, nell'ordine.
const celle = (moves) => {
  iniziale.team1 = [{ ...iniziale.team1[0], key: 'pikachu', moves }, ...iniziale.team1.slice(1)]
  const h = renderToStaticMarkup(<PokemonPanel team="team1" index={0} />)
  return { h, celle: h.split('data-cella-mossa').slice(1) }
}
const righe = (s) => [...s.matchAll(/data-sotto-riga="([^"]+)"/g)].map(m => m[1])

describe('sotto-riga sotto la mossa', () => {
  it('Omaggio ai KO e Cadutamassi: ciascuna riga nella cella della sua mossa', () => {
    const { celle: c } = celle(['protect', 'last respects', 'rock blast', null])
    expect(c).toHaveLength(4)
    expect(c.map(righe)).toEqual([[], ['last-respects'], ['colpi'], []])
  })
  it('nessuna riga in fondo alla griglia: ognuna compare una volta sola', () => {
    const { h } = celle(['last respects', 'rock blast', null, null])
    expect(righe(h)).toEqual(['last-respects', 'colpi'])
  })
  it('due mosse multi-colpo: una sola sotto-riga, sotto la prima', () => {
    const { celle: c } = celle(['bullet seed', 'rock blast', null, null])
    expect(c.map(righe)).toEqual([['colpi'], [], [], []])
  })
  it('senza mosse che la richiedano non compare niente', () => {
    expect(righe(celle(['protect', null, null, null]).h)).toEqual([])
  })

  // Sul tocco (XX): l'area da 44×44 del bottone si sovrapponeva alle vicine (passo 28 px) e alla mossa sotto.
  // Ora 32×32 con gap 2 e area 34×40, dentro la riga da 40 px. La misura vera (elementFromPoint) è in Chrome.
  it('tocco: pastiglie 32 px e area di tocco che non esce dal passo né dalla riga', () => {
    for (const mosse of [['last respects', null, null, null], ['rock blast', null, null, null]]) {
      const h = celle(mosse).h
      const pastiglie = [...h.matchAll(/<button[^>]*class="([^"]*)"[^>]*>(\d+)<\/button>/g)].filter(m => m[1].includes('size-6'))
      expect(pastiglie.length).toBeGreaterThanOrEqual(4)
      for (const [, cls] of pastiglie) {
        expect(cls).toContain('pointer-coarse:size-8')
        expect(cls).toContain('pointer-coarse:after:w-[34px]')
        expect(cls).toContain('pointer-coarse:after:h-10')
      }
    }
  })
})
