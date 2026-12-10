// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import useCalcStore from '../store/useCalcStore'
import ModificatoriTeam from './ModificatoriTeam.jsx'

// ── ControlBar ─────────────────────────────────────────────────────────────
//
// Solo i modificatori di squadra. Le azioni sono andate dove agiscono (S3):
// Solo KO nella legenda della matrice (DamageTable), Libreria e Condividi
// nell'intestazione (AzioniCondivise), Importa / Esporta / Cancella
// nell'editor di ciascun team (editor/AzioniTeam).

export default function ControlBar() {
  const { t } = useTranslation()
  const idTitolo     = useId()
  const helpingHand  = useCalcStore(s => s.helpingHand)
  const auroraVeil   = useCalcStore(s => s.auroraVeil)
  const lightScreen  = useCalcStore(s => s.lightScreen)
  const reflect      = useCalcStore(s => s.reflect)
  const crit         = useCalcStore(s => s.crit)
  const tailwind     = useCalcStore(s => s.tailwind)
  const battery      = useCalcStore(s => s.battery)
  const powerSpot    = useCalcStore(s => s.powerSpot)
  const steelySpirit = useCalcStore(s => s.steelySpirit)
  const friendGuard  = useCalcStore(s => s.friendGuard)
  const flowerGift   = useCalcStore(s => s.flowerGift)
  const protect      = useCalcStore(s => s.protect)
  const toggleModifier = useCalcStore(s => s.toggleModifier)

  const modVals = {
    helpingHand, auroraVeil, lightScreen, reflect, crit, tailwind,
    battery, powerSpot, steelySpirit, friendGuard, flowerGift, protect,
  }

  return (
    <div className="mb-4">
      {/* role="region" e non <section>: il banco layout:gen riconosce il
          ReportPanel come l'UNICA <section> della pagina (gen-layout.mjs:165). */}
      <div role="region" aria-labelledby={idTitolo} className="bg-gray-900 rounded-xl border border-line px-4 py-3 grid gap-3">
        <div>
          <h2 id={idTitolo} className="text-sm font-medium text-gray-100">{t('modificatori.titolo')}</h2>
          <p className="mt-0.5 text-xs text-gray-400">{t('modificatori.sottotitolo')}</p>
        </div>

        {/* Un riquadro per squadra, con un solo albero per telefono e desktop:
            prima i dodici interruttori erano scritti due volte, con sigle sul
            telefono («CV» per Ventoincoda). */}
        <div className="grid grid-cols-1 min-[1181px]:grid-cols-2 gap-3">
          {[
            { lato: 't1', nome: 'Team 1' },
            { lato: 't2', nome: 'Team 2' },
          ].map(({ lato, nome }) => (
            <ModificatoriTeam key={lato} lato={lato} nome={nome} valori={modVals}
              onToggle={(mod) => toggleModifier(mod, lato)} />
          ))}
        </div>
      </div>
    </div>
  )
}
