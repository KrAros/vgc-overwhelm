// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { ABILITY_EFFECTS } from '../data/abilityEffects.js'

/**
 * Quale flag accende la levetta di un'abilità, o null se non ne ha.
 * La levetta sta sul chip dell'abilità (`LevettaAbilita`); il riquadro qui sotto
 * ne mostra solo lo stato a parole. Un'abilità sola per Pokémon: un flag solo.
 */
export function flagLevetta(key) {
  const e = ABILITY_EFFECTS[key]
  if (key === 'flash-fire') return 'flashFireActive'
  if (key === 'eelevate') return 'eelevateKOActive'
  if (key === 'intimidate') return 'intimidateActive'
  if (e?.boostAssorbimento) return 'assorbimentoAttivo'
  if (e?.plusMinus || e?.caricata || e?.protean || e?.stakeout || e?.slowStart
      || e?.trace || e?.supersweetSyrup || e?.battleBond) return 'interruttore'
  return null
}
