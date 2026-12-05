// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { normalizeAbilityKey } from '../../data/abilityEffects.js'
import { useTranslation } from 'react-i18next'

/**
 * La levetta sul chip dell'abilità (a destra). 44×36 di area, 30×18 di disegno.
 * Il nome è quello dell'abilità; lo stato lo dice `aria-checked`.
 */
export function LevettaAbilita({ nome, acceso, onToggle }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={acceso}
      aria-label={nome}
      onClick={onToggle}
      className="flex h-9 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-teal-400"
    >
      <span className={`relative h-[18px] w-[30px] rounded-full transition-colors ${acceso ? 'bg-green-500' : 'bg-gray-500'}`}>
        <span className={`absolute top-[3px] h-3 w-3 rounded-full bg-white transition-all ${acceso ? 'left-[15px]' : 'left-[3px]'}`} />
      </span>
    </button>
  )
}

/**
 * Resta solo il contatore dei KO alleati di Supreme Overlord: è un INPUT del
 * calcolo, non un'informazione, e senza di lui l'effetto sarebbe irraggiungibile.
 * Le altre abilità hanno descrizione nel popup e levetta sul chip.
 */
export default function AbilityFlags({ ability, flags, onFlagChange }) {
  const { t } = useTranslation()
  if (normalizeAbilityKey(ability) !== 'supreme-overlord') return null
  const kos = flags.supremeOverlordKOs || 0
  return (
    <div className="flex items-center gap-2 mt-1.5 px-1 py-1 bg-purple-950/30 border border-purple-800/30 rounded text-xs">
      <span className="text-gray-400 shrink-0">{t('editor.allies_ko')}</span>
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            type="button"
            onClick={() => onFlagChange('supremeOverlordKOs', n)}
            className={`w-5 h-5 rounded text-[10px] font-bold transition-colors ${
              kos === n ? 'bg-green-500 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <span className={kos > 0 ? 'text-green-300' : 'text-gray-400'}>
        {kos > 0 ? `×${(1 + kos * 0.1).toFixed(1)} Atk/SpAtk` : t('editor.no_boost')}
      </span>
    </div>
  )
}
