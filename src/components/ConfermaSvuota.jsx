// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useTranslation } from 'react-i18next'
import FinestraModale from './FinestraModale'

/** Conferma di «Svuota squadra»: nomina la squadra e quanti Pokémon si perdono. «Annulla» ha il focus. */
export default function ConfermaSvuota({ num, quanti, onAnnulla, onConferma }) {
  const { t } = useTranslation()
  return (
    <FinestraModale nome={t('ui.clear_confirm_title', { n: num })} onChiudi={onAnnulla} larghezza="max-w-sm">
      <div className="p-4">
        <h2 className="mb-1.5 text-sm font-semibold text-gray-100">{t('ui.clear_confirm_title', { n: num })}</h2>
        <p className="mb-4 text-xs leading-relaxed text-gray-400">{t('ui.clear_confirm_body', { count: quanti })}</p>
        <div className="flex justify-end gap-2">
          <button type="button" data-autofocus onClick={onAnnulla}
            className="h-11 rounded-lg border border-gray-600 bg-gray-700 px-4 text-xs text-gray-100 hover:bg-gray-600">
            {t('ui.cancel')}
          </button>
          <button type="button" onClick={onConferma}
            className="h-11 rounded-lg bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-600">
            {t('ui.clear_confirm_action', { n: num })}
          </button>
        </div>
      </div>
    </FinestraModale>
  )
}
