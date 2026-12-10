// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { normalizeAbilityKey } from '../../data/abilityEffects.js'
import { useTranslation } from 'react-i18next'

/**
 * La levetta sul chip dell'abilità (a destra). 48×36 di area, 36×20 di disegno.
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
      className="flex h-9 w-12 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-gray-100"
    >
      <span className={`relative h-5 w-9 rounded-full transition-colors ${acceso ? 'bg-green-500' : 'bg-gray-600'}`}>
        <span className={`absolute left-0.5 top-0.5 size-4 rounded-full bg-white transition-transform ${acceso ? 'translate-x-4' : ''}`} />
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
            className={`w-5 h-5 rounded text-xs font-medium transition-colors ${
              kos === n ? 'bg-green-700 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-gray-100'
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
