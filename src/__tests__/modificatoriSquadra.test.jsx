// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * Ogni interruttore di squadra, passando da `useFieldState`, muove i numeri
 * della matrice. `battleState.test.js` prova `buildField` da solo e non vede
 * un valore che l'hook non legge dallo store.
 *
 * In SSR zustand legge `getInitialState()`: si scrive lì e si ripristina.
 */

import { describe, it, expect, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import useCalcStore from '../store/useCalcStore'
import useFieldState from '../hooks/useFieldState'
import { costruisciMatrice } from '../lib/matrice.js'

const iniziale = useCalcStore.getInitialState()
const copia = { ...iniziale }
afterEach(() => Object.assign(iniziale, copia))

const slot = (key, ability) => ({
  key, ability, moves: ['iron head', 'flash cannon'],
  sps: [0, 0, 0, 0, 0, 0], nature: 'hardy', item: null,
  atkBoost: 0, defBoost: 0, spAtkBoost: 0, spDefBoost: 0, speBoost: 0,
  abilityFlags: {}, lastRespectsKOs: 0,
})
// Unseen Fist: l'unica via per cui «Protezione» cambia un numero.
const TEAM_1 = [slot('urshifu', 'unseen fist')]
const TEAM_2 = [slot('garchomp', null)]

function matriceDalloStore() {
  let campo
  const Sonda = () => { campo = useFieldState(); return null }
  renderToStaticMarkup(<Sonda />)
  return JSON.stringify(costruisciMatrice(TEAM_1, TEAM_2, campo, 50))
}

describe('modificatori di squadra', () => {
  it.each(['friendGuard', 'battery', 'powerSpot', 'steelySpirit', 'flowerGift', 'protect'])(
    '%s acceso cambia i numeri', (nome) => {
      iniziale.weather = 'sun' // Regalfiore vale solo col sole, anche nel controllo
      const spento = matriceDalloStore()
      iniziale[nome] = { t1: true, t2: true }
      expect(matriceDalloStore()).not.toBe(spento)
    })
})
