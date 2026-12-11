// SPDX-License-Identifier: AGPL-3.0-or-later
/** Il riquadro del cumulativo dice quando è la Baccacedro a cambiare il verdetto. */
import { describe, it, expect, beforeAll } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import { CumulativePanel } from '../components/ReportPanel.jsx'
import { emptyPokemon } from '../store/useCalcStore.js'

beforeAll(() => caricaLingua('it'))

const att = { ...emptyPokemon(), key: 'garchomp', moves: ['earthquake'] }
// Terremoto in doppio fa 70-84 su 221 PS: due colpi bastano per 140, la bacca ne ridà 55.
const pannello = (item) => {
  const def = { ...emptyPokemon(), key: 'amoonguss', sps: [32, 0, 0, 0, 32, 0], ps: 140, item }
  const voce = { atk: att, def, dir: 't1' }
  return renderToStaticMarkup(<CumulativePanel entries={[voce, voce]} />)
}

describe('cumulativo e Baccacedro', () => {
  it('senza bacca il KO è garantito e non si nomina nulla', () => {
    expect(pannello('')).toContain('✓ Garantito KO<')
    expect(pannello('')).not.toContain('Baccacedro')
  })

  it('con la bacca non c\'è KO, e il riquadro dice perché', () => {
    expect(pannello('sitrus berry')).toContain('✗ Nessun KO dopo Recupero Baccacedro<')
  })
})
