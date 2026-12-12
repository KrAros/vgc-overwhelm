// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/** «Fails (mossa)» in matrice: la parola e il nome della mossa si leggono nella lingua scelta.
 *  Le quattro mosse che il motore fa fallire da sole (`reason: 'move'`). Restano fuori, di proposito:
 *  il meteo estremo, lo strumento e l'abilità (ancora in inglese). */

import { describe, it, expect, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { caricaLingua } from '../i18n.js'
import useCalcStore, { emptyPokemon } from '../store/useCalcStore'
import DamageTable from '../components/DamageTable.jsx'

const iniziale = useCalcStore.getInitialState()
const copia = { ...iniziale }
afterEach(() => Object.assign(iniziale, copia))

const squadra = (key, mossa, strumento = '') => [{ ...emptyPokemon(), key, item: strumento, moves: [mossa, '', '', ''] }, ...Array(5).fill(null).map(emptyPokemon)]

// [mossa, difensore, nome it, nome en]
const CASI = [
  ['dream eater', 'charizard', 'Mangiasogni', 'Dream Eater'],
  ['fling', 'charizard', 'Lancio', 'Fling'],
  ['natural gift', 'charizard', 'Dononaturale', 'Natural Gift'],
  ['sheer cold', 'glaceon', 'Purogelo', 'Sheer Cold'],
]

describe('«Fails» in matrice', () => {
  it.each(CASI.flatMap(([m, d, it_, en]) => [['it', m, d, `Fallisce (${it_})`], ['en', m, d, `Fails (${en})`]]))(
    '%s · %s contro %s → %s', async (lingua, mossa, difensore, atteso) => {
      await caricaLingua(lingua)
      Object.assign(iniziale, { team1: squadra('gengar', mossa), team2: squadra(difensore, 'protect') })
      expect(renderToStaticMarkup(<DamageTable onCellSelect={() => {}} />)).toContain(atteso)
    })

  // A cumulativo attivo il disco ①② (14 px, in alto a sinistra) copriva la prima riga del testo che riempie
  // la cella da 47 px («llisce» al posto di «Fallisce»): ora il testo parte sotto il disco.
  it('telefono, a cumulativo: il testo di «Fallisce» parte sotto il disco', async () => {
    await caricaLingua('it')
    const t1 = squadra('gengar', 'dream eater'); t1[1] = { ...emptyPokemon(), key: 'incineroar', moves: ['flare blitz', '', '', ''] }
    Object.assign(iniziale, { team1: t1, team2: squadra('charizard', 'protect') })
    const classeEtichetta = (hash) => {
      globalThis.window = { location: { search: '', origin: 'http://test', pathname: '/', hash } }
      return renderToStaticMarkup(<DamageTable onCellSelect={() => {}} />).match(/class="([^"]*)">Fallisce \(Mangiasogni\)/)?.[1] ?? ''
    }
    expect(classeEtichetta('')).not.toContain('max-[721px]:pt-3')
    expect(classeEtichetta('#c=0.0.t1&c2=1.0.t1')).toContain('max-[721px]:pt-3')
    delete globalThis.window
  })
})
