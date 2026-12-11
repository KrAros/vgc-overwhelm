// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useTranslation } from 'react-i18next'
import FinestraModale from './FinestraModale'

/** Conferma di un'azione che non si annulla: il focus parte su Annulla; Esc, ✕ e clic fuori annullano. */
export default function ConfermaModale({ titolo, testo, azione, onAnnulla, onConferma }) {
  const { t } = useTranslation()
  const bottone = 'h-9 max-[721px]:h-11 rounded-lg px-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-100'
  return (
    <FinestraModale nome={titolo} onChiudi={onAnnulla} larghezza="max-w-[360px]" inBasso>
      <div className="flex items-center justify-between gap-2 border-b border-line py-1 pl-4 pr-1">
        <span className="text-sm font-medium text-gray-100">{titolo}</span>
        <button type="button" aria-label={t('ui.close')} onClick={onAnnulla}
          className="grid size-11 shrink-0 place-items-center rounded-lg text-gray-400 hover:text-gray-200">✕</button>
      </div>
      <div className="overflow-y-auto p-4">
        <p className="text-xs text-gray-300">{testo}</p>
        <div className="mt-4 grid grid-flow-col auto-cols-fr gap-2">
          <button type="button" data-autofocus onClick={onAnnulla} className={`${bottone} bg-gray-700 text-gray-100 hover:bg-gray-600`}>
            {t('ui.cancel')}
          </button>
          <button type="button" onClick={onConferma} className={`${bottone} bg-red-700 font-medium text-white hover:bg-red-600`}>
            {azione}
          </button>
        </div>
      </div>
    </FinestraModale>
  )
}
