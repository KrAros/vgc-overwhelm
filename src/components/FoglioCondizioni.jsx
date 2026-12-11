// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import useTrappolaFocus from '../hooks/useTrappolaFocus'
import { FIELDS, WEATHERS, radioDopoTasto } from '../lib/condizioni'

/**
 * Il foglio delle condizioni sul telefono (S3, Task 7, mockup «Soluzione 1»):
 * sale dal basso sopra un velo, con le stesse undici scelte dei chip desktop.
 * Ogni scelta vale subito (stessi setter dello store di TopBar); «Applica»,
 * Esc e il velo chiudono soltanto. Niente voce di cronologia: Indietro non lo chiude.
 *
 * Riceve valori e azioni da TopBar invece di leggerli dallo store, come
 * ModificatoriTeam: in SSR zustand dà solo lo stato iniziale.
 * Va montato solo quando è aperto: il focus si prende al montaggio.
 */
export default function FoglioCondizioni({ valori, azioni, onChiudi }) {
  const { t } = useTranslation()
  const id = useId()
  const rif = useRef(null)
  const sulTasto = useTrappolaFocus(rif, onChiudi)
  const { trickRoom, doubleTarget, terrain, weather } = valori

  // Avversari: uno dei due è sempre attivo (toggleDoubleTarget inverte, il già attivo non si tocca).
  const avversari = [true, false]
  const scegliAvversari = (v) => { if (doubleTarget !== v) azioni.toggleDoubleTarget() }
  // Campo e meteo: interruttori. I setter spengono se ricevono il valore corrente.
  const interruttori = [
    { id: 'campo', etichetta: t('ui.field'), attivo: terrain, scelte: FIELDS, scegli: azioni.setTerrain },
    { id: 'meteo', etichetta: t('ui.weather'), attivo: weather, scelte: WEATHERS, scegli: azioni.setWeather },
  ]

  return (
    <div ref={rif} onKeyDown={sulTasto} className="fixed inset-0 z-50">
      <div aria-hidden="true" onClick={onChiudi} className="absolute inset-0 bg-black/55" />
      <div role="dialog" aria-modal="true" aria-labelledby={`${id}-titolo`} tabIndex={-1} data-autofocus
        className="absolute inset-x-0 bottom-0 grid max-h-[90vh] gap-3 overflow-y-auto rounded-t-2xl border-t border-line2 bg-gray-900 px-4 pt-3 pb-4 motion-safe:animate-[entra-dal-basso_200ms_ease-out]">
        <div aria-hidden="true" className="mx-auto h-1 w-8 rounded-full bg-line2" />
        <h2 id={`${id}-titolo`} className="text-sm font-medium text-gray-100">{t('condizioni.titolo')}</h2>

        <div role="group" aria-labelledby={`${id}-opzioni`}>
          <div id={`${id}-opzioni`} className="mb-2 text-xs text-gray-400">{t('ui.options')}</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={trickRoom} onClick={azioni.toggleTrickRoom} className={chip}>
              {t('moves.trick room')}
            </button>
          </div>
        </div>

        <div>
          <div id={`${id}-avversari`} className="mb-2 text-xs text-gray-400">{t('ui.enemies_on_field')}</div>
          {/* Radiogroup: un solo chip nel giro del Tab, le frecce scelgono (pattern ARIA). */}
          <div role="radiogroup" aria-labelledby={`${id}-avversari`} className="flex flex-wrap gap-2"
            onKeyDown={e => {
              const i = radioDopoTasto(e.key, avversari.indexOf(doubleTarget), avversari.length)
              if (i === null) return
              e.preventDefault()
              scegliAvversari(avversari[i])
              e.currentTarget.querySelectorAll('[role="radio"]')[i].focus()
            }}>
            {avversari.map(v => (
              <button key={String(v)} type="button" role="radio" aria-checked={doubleTarget === v}
                tabIndex={doubleTarget === v ? 0 : -1} onClick={() => scegliAvversari(v)} className={chip}>
                {v ? '2' : '1'}
              </button>
            ))}
          </div>
        </div>

        {interruttori.map(g => (
          <div key={g.id} role="group" aria-labelledby={`${id}-${g.id}`}>
            <div id={`${id}-${g.id}`} className="mb-2 text-xs text-gray-400">{g.etichetta}</div>
            <div className="flex flex-wrap gap-2">
              {g.scelte.map(({ key }) => (
                <button key={key} type="button" aria-pressed={g.attivo === key} onClick={() => g.scegli(key)} className={chip}>
                  {t('ui.' + key)}
                </button>
              ))}
            </div>
          </div>
        ))}

        <button type="button" onClick={onChiudi}
          className="min-h-11 w-full rounded-lg bg-gray-100 text-sm font-medium text-gray-950">
          {t('condizioni.applica')}
        </button>
      </div>
    </div>
  )
}

// `chip` condiviso (index.css): l'attivo (aria-pressed / aria-checked) è tinto d'ambra. 44 px, 14 di lato come `.sheet .chip`.
const chip = 'chip min-h-11 px-3.5'
