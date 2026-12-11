// SPDX-License-Identifier: AGPL-3.0-or-later
/** Il riquadro KO del dettaglio deve contare la Baccacedro, come la riga sotto «Risultato». */
import { describe, it, expect, beforeAll } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import { MoveCard } from '../components/ReportPanel.jsx'
import { buildSmogonString } from '../utils/smogonString.js'
import { emptyPokemon } from '../store/useCalcStore.js'

beforeAll(() => caricaLingua('it'))

const ATT = { ...emptyPokemon(), key: 'garchomp' }
const dif = (item) => ({ ...emptyPokemon(), key: 'primarina', item })
/** Un colpo fisso di `colpo` danni su 100 PS massimi. */
const fisso = (colpo, defPS = 100) =>
  ({ rolls: Array(16).fill(colpo), minDmg: colpo, maxDmg: colpo, minPct: colpo, maxPct: colpo, defHP: 100, defPS })
const pannello = (item, colpo, defPS, move = 'earthquake') => renderToStaticMarkup(
  <MoveCard atk={ATT} def={dif(item)} move={move} result={fisso(colpo, defPS)} field={{}}
    computedMoves={[]} activeMoveKey={move} onMoveSelect={() => {}} />)
const riquadro = (item, colpo, defPS) =>
  pannello(item, colpo, defPS).match(/text-xl\/\[1\.4\][^>]*>[^<]*<\/div><div><span[^>]*>([^<]*)</)[1]

describe('riquadro KO e Baccacedro', () => {
  it('con la bacca servono più colpi (il controllo senza bacca resta a 2)', () => {
    expect(riquadro('', 55)).toBe('Garantito 2HKO')
    expect(riquadro('sitrus berry', 55)).toBe('Garantito 3HKO dopo Recupero Baccacedro')
  })

  it('su un bersaglio ferito la cura è un quarto del massimo, non del residuo', () => {
    // 60-40=20, +25=45, resta in piedi al secondo (con +15 moriva).
    expect(riquadro('sitrus berry', 40, 60)).toBe('Garantito 3HKO dopo Recupero Baccacedro')
  })
})

describe('la Baccacedro nell\'analisi del turno e in «Copia»', () => {
  it('i PS della bacca si aggiungono solo se il colpo porta a metà vita o sotto', () => {
    expect(pannello('sitrus berry', 20)).not.toContain('>Baccacedro<')
    expect(pannello('sitrus berry', 55)).toContain('>Baccacedro<')
  })

  it('il testo copiato conta la bacca', () => {
    const copia = (item) => buildSmogonString(ATT, dif(item), 'earthquake', fisso(55), {})
    expect(copia('')).toMatch(/guaranteed 2HKO$/)
    expect(copia('sitrus berry')).toMatch(/guaranteed 3HKO after Sitrus Berry recovery$/)
  })

  it('il testo copiato parte dai PS correnti, non dal massimo', () => {
    const copia = (item, colpo, ps) => buildSmogonString(ATT, dif(item), 'earthquake', fisso(colpo, ps), {})
    expect(copia('', 35)).toMatch(/guaranteed 3HKO$/)
    expect(copia('', 35, 60)).toMatch(/guaranteed 2HKO$/)
    // Come il riquadro: con la bacca la cura resta un quarto del massimo.
    expect(copia('sitrus berry', 40, 60)).toMatch(/guaranteed 3HKO after Sitrus Berry recovery$/)
  })
})

describe('l\'analisi del turno: una frase sola e il contraccolpo su una riga sua', () => {
  it('sotto «Risultato» non c\'è più la frase della bacca: la dice il riquadro', () => {
    expect(pannello('sitrus berry', 55).match(/dopo Recupero Baccacedro/g)).toHaveLength(1)
  })

  it('il contraccolpo ha la sua riga, col nome di chi lo subisce', () => {
    expect(pannello('', 40, 100, 'wave crash')).toContain('>Contraccolpo · Garchomp<')
    expect(pannello('', 40, 100)).not.toContain('Contraccolpo')
  })
})
