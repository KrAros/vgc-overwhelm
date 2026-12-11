// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useTranslation } from 'react-i18next'
import useCalcStore, { encodeTeamsToURL } from '../store/useCalcStore'
import useFieldState from '../hooks/useFieldState'

/**
 * Condividi: agisce su entrambe le squadre, quindi non sta nell'editor di una
 * sola (S3). Nell'intestazione col puntatore, sopra gli editor sul telefono:
 * `className` dice dove si vede. La Libreria si apre dall'editor di ogni team.
 */
export default function AzioniCondivise({ className }) {
  const { t } = useTranslation()
  const campo   = useFieldState()
  const team1   = useCalcStore(s => s.team1)
  const team2   = useCalcStore(s => s.team2)
  const mostraAvviso = useCalcStore(s => s.mostraAvviso)

  function handleShare() {
    // Il campo entra nel link dalla sessione C: senza, "questo attacco sotto
    // Trick Room con Reflect" arrivava all'altro come un attacco qualsiasi.
    const encoded = encodeTeamsToURL(team1, team2, campo)
    const url = window.location.origin + window.location.pathname + `?share=${encoded}`
    navigator.clipboard.writeText(url).then(() => mostraAvviso(t('ui.link_copied')))
  }

  // Come il mockup: `ctl` da 32 px nell'intestazione, `chip` da 44 px sopra gli editor sul telefono.
  const chip = 'min-[721px]:ctl min-h-8 max-[721px]:chip max-[721px]:min-h-11'

  return (
    <div className={className}>
      <button type="button" onClick={handleShare} className={chip}>
        {t('ui.share')}
      </button>
    </div>
  )
}
