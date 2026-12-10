// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useState, lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import useCalcStore, { encodeTeamsToURL } from '../store/useCalcStore'
import useFieldState from '../hooks/useFieldState'

// Si scarica solo al clic, per tenere il bundle d'ingresso sotto la soglia (sessione E).
const TeamLibraryModal = lazy(() => import('./TeamLibraryModal.jsx'))

/**
 * Libreria team e Condividi: agiscono su entrambe le squadre, quindi non stanno
 * nell'editor di una sola (S3). Nell'intestazione col puntatore, sopra gli
 * editor sul telefono: `className` dice dove si vedono.
 */
export default function AzioniCondivise({ className }) {
  const { t } = useTranslation()
  const campo   = useFieldState()
  const team1   = useCalcStore(s => s.team1)
  const team2   = useCalcStore(s => s.team2)
  const setTeam = useCalcStore(s => s.setTeam)
  const [showLibrary, setShowLibrary] = useState(false)
  const [feedback, setFeedback] = useState('')

  function handleShare() {
    // Il campo entra nel link dalla sessione C: senza, "questo attacco sotto
    // Trick Room con Reflect" arrivava all'altro come un attacco qualsiasi.
    const encoded = encodeTeamsToURL(team1, team2, campo)
    const url = window.location.origin + window.location.pathname + `?share=${encoded}`
    navigator.clipboard.writeText(url).then(() => {
      setFeedback(t('ui.link_copied'))
      setTimeout(() => setFeedback(''), 2500)
    })
  }

  // 28 px col puntatore, 44 px sul telefono (bersaglio di tocco).
  const chip = 'inline-flex items-center min-h-7 max-[721px]:min-h-11 px-3 rounded-lg border text-xs transition-colors hover:bg-gray-700'

  return (
    <div className={`relative ${className}`}>
      {/* Il messaggio sta sotto i pulsanti, fuori dal flusso: nell'intestazione non sposta niente. */}
      {feedback && <span className="absolute right-0 top-full z-10 mt-1 whitespace-nowrap rounded border border-gray-700 bg-gray-900 px-2 py-1 text-xs text-green-400">{feedback}</span>}
      <button type="button" onClick={() => setShowLibrary(true)} className={`${chip} border-amber-700/40 text-amber-300`}>
        {t('ui.team_library')}
      </button>
      <button type="button" onClick={handleShare} className={`${chip} border-gray-600 text-gray-300`}>
        {t('ui.share')}
      </button>
      {showLibrary && (
        <Suspense fallback={null}>
          <TeamLibraryModal
            onClose={() => setShowLibrary(false)}
            team1={team1}
            team2={team2}
            setTeam={setTeam}
          />
        </Suspense>
      )}
    </div>
  )
}
