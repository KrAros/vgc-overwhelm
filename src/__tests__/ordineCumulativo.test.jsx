// SPDX-License-Identifier: AGPL-3.0-or-later
/** Nel cumulativo ① è chi colpisce per primo, non la prima casella cliccata. */
import { describe, it, expect, beforeAll } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import { CumulativePanel } from '../components/ReportPanel.jsx'
import { ordineCumulativo } from '../lib/ordineCumulativo.js'
import { emptyPokemon } from '../store/useCalcStore.js'

beforeAll(() => caricaLingua('it'))

const slot = (key, moves) => ({ ...emptyPokemon(), key, moves })
const def = slot('amoonguss', [])
const lento = { ri: 0, ci: 0, atk: slot('scizor', ['x-scissor', 'bullet punch']), def, dir: 't1' }
const veloce = { ri: 1, ci: 0, atk: slot('garchomp', ['earthquake']), def, dir: 't1' }
const ordine = (a, ma, b, mb, campo = {}) => ordineCumulativo([a, b], [ma, mb], campo)

describe('ordineCumulativo', () => {
  it('decide la velocità, non la posizione nella selezione', () => {
    expect(ordine(lento, 'x-scissor', veloce, 'earthquake')).toBe(1)
    expect(ordine(veloce, 'earthquake', lento, 'x-scissor')).toBe(0)
  })

  it('la priorità vince sulla velocità e la Distortozona la rovescia', () => {
    expect(ordine(lento, 'bullet punch', veloce, 'earthquake')).toBe(0)
    expect(ordine(lento, 'x-scissor', veloce, 'earthquake', { trickRoom: true })).toBe(0)
  })

  it('a parità di velocità non c\'è un primo', () => {
    expect(ordine(veloce, 'earthquake', veloce, 'earthquake')).toBe(null)
  })
})

describe('il pannello', () => {
  it('elenca per primo chi colpisce per primo, anche se cliccato per secondo', () => {
    const html = renderToStaticMarkup(<CumulativePanel entries={[lento, veloce]} />)
    const nomi = [...html.matchAll(/truncate font-medium[^>]*>([^<]+)</g)].map(m => m[1])
    expect(nomi).toEqual(['garchomp', 'scizor'])
  })
})
