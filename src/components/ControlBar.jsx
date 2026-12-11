// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import useCalcStore from '../store/useCalcStore'
import ModificatoriTeam from './ModificatoriTeam.jsx'
import { NOME_MODIFICATORE, attiviDelLato } from '../lib/modificatori'

// ── ControlBar ─────────────────────────────────────────────────────────────
//
// Solo i modificatori di squadra. Le azioni sono andate dove agiscono (S3):
// Solo KO nella legenda della matrice (DamageTable), Libreria e Condividi
// nell'intestazione (AzioniCondivise), Importa / Esporta / Cancella
// nell'editor di ciascun team (editor/AzioniTeam).

const SQUADRE = [
  { lato: 't1', nome: 'Team 1' },
  { lato: 't2', nome: 'Team 2' },
]

// `apertaIniziale` serve ai test: in SSR non si può cliccare.
export default function ControlBar({ apertaIniziale = false }) {
  const { t } = useTranslation()
  const idTitolo     = useId()
  const idCorpo      = useId()
  const [aperta, setAperta] = useState(apertaIniziale)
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
      <div role="region" aria-labelledby={idTitolo} className="bg-gray-900 rounded-xl border border-line">
        <h2>
          <button type="button" aria-expanded={aperta} aria-controls={idCorpo} onClick={() => setAperta(!aperta)}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 max-[721px]:min-h-11 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-gray-100">
            <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <span id={idTitolo} className="text-sm font-medium text-gray-100">{t('modificatori.titolo')}</span>
              <span className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
                {SQUADRE.map(({ lato, nome }) => {
                  const attivi = attiviDelLato(modVals, lato)
                  return (
                    <span key={lato} className="flex min-w-0 items-center gap-1.5">
                      {attivi.length ? (
                        <>
                          <span className="shrink-0">{nome}</span>
                          <span className="min-w-0 text-brace">{attivi.map(k => t(NOME_MODIFICATORE[k])).join(' · ')}</span>
                        </>
                      ) : t('modificatori.vuoto', { nome })}
                    </span>
                  )
                })}
              </span>
            </span>
            <svg className={`size-4 shrink-0 text-gray-400 ${aperta ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
        </h2>

        {/* Un riquadro per squadra, con un solo albero per telefono e desktop:
            prima i dodici interruttori erano scritti due volte, con sigle sul
            telefono («CV» per Ventoincoda). Chiusa si nasconde, non si smonta. */}
        <div id={idCorpo} hidden={!aperta} className="grid grid-cols-1 min-[1181px]:grid-cols-2 gap-3 px-4 pb-3">
          {SQUADRE.map(({ lato, nome }) => (
            <ModificatoriTeam key={lato} lato={lato} nome={nome} valori={modVals}
              onToggle={(mod) => toggleModifier(mod, lato)} />
          ))}
        </div>
      </div>
    </div>
  )
}
