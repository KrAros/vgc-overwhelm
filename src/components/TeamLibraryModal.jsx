// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import FinestraModale from './FinestraModale'
import ConfermaModale from './ConfermaModale.jsx'
import IconaAzione from './editor/IconaAzione.jsx'
import { ICONE } from './editor/barraAzioni.js'
import useCalcStore from '../store/useCalcStore'
import { spriteUrl, fallbackSpriteUrl } from '../utils/sprite'
import { formatPokeName, nomeCompleto } from '../utils/nomiPokemon'
import { loadSavedTeams, persistSavedTeams, MAX_SAVED_TEAMS } from '../lib/libreriaTeam.js'

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: '2-digit' })
  } catch { return '' }
}

/** Un posto della squadra: sprite col nome sotto, come le schede dell'editor. */
function Posto({ slotKey }) {
  const [err, setErr] = useState(false)
  return (
    <div className="flex h-16 min-w-0 flex-col items-center justify-center rounded-md border border-line bg-gray-900 px-1">
      {slotKey ? (
        <>
          <img src={err ? fallbackSpriteUrl(slotKey) : spriteUrl(slotKey)} alt="" onError={() => setErr(true)} className="size-8 object-contain" />
          <span title={nomeCompleto(slotKey)} className="max-w-full truncate text-xs text-gray-300">{formatPokeName(slotKey)}</span>
        </>
      ) : <span className="text-xs text-gray-400">—</span>}
    </div>
  )
}

/**
 * Libreria team: carica ed elimina. Si salva dall'editor («Salva»).
 * `team` è quello da cui è stata aperta: il suo «Carica» è in ambra.
 * I team salvati stanno in localStorage più stato locale, non nello store.
 */
export default function TeamLibraryModal({ onClose, setTeam, team }) {
  const { t } = useTranslation()
  const mostraAvviso = useCalcStore(s => s.mostraAvviso)
  const [savedTeams, setSavedTeams] = useState(() => loadSavedTeams())
  const [daEliminare, setDaEliminare] = useState(null)
  const [daCaricare, setDaCaricare] = useState(null)
  const squadre = { team1: useCalcStore(s => s.team1), team2: useCalcStore(s => s.team2) }
  const chiudi = useRef(null)

  function loadTeam(entry, target) {
    setTeam(target, entry.slots)
    mostraAvviso(t('ui.team_library_loaded', { name: entry.name, n: target === 'team1' ? 1 : 2 }))
    onClose()
  }

  // Si chiede conferma solo se c'è qualcosa da perdere.
  function chiediCarica(entry, target) {
    if (squadre[target].some(p => p?.key)) setDaCaricare({ entry, target })
    else loadTeam(entry, target)
  }

  function elimina() {
    const updated = savedTeams.filter(s => s.id !== daEliminare.id)
    setSavedTeams(updated)
    persistSavedTeams(updated)
    setDaEliminare(null)
    // Il bottone che aveva il focus sparisce con la scheda: si torna sulla ✕, così Esc funziona ancora.
    requestAnimationFrame(() => chiudi.current?.focus())
  }

  const bottone = 'h-9 max-[721px]:h-11 w-32 max-[721px]:w-auto max-[721px]:flex-1 rounded-lg border text-xs'
  const colore = (target) => target === team
    ? 'border-brace/50 bg-brace/15 text-brace hover:bg-brace/25'
    : 'border-line text-gray-400 hover:bg-gray-700 hover:text-gray-100'

  return (
    <>
      <FinestraModale nome={t('ui.team_library')} onChiudi={onClose}>
        <div className="flex shrink-0 items-center gap-2 border-b border-line py-1 pl-4 pr-1">
          <span className="flex items-center gap-2 text-sm font-medium text-gray-100">
            <IconaAzione d={ICONE.libreria} />
            {t('ui.team_library')}
          </span>
          <span className="text-xs text-gray-400">{t('ui.team_library_count', { count: savedTeams.length, max: MAX_SAVED_TEAMS })}</span>
          <button type="button" ref={chiudi} aria-label={t('ui.close')} onClick={onClose}
            className="ml-auto grid size-11 shrink-0 place-items-center rounded-lg text-gray-400 hover:text-gray-200">✕</button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {savedTeams.length === 0 && (
            <p className="px-4 py-6 text-center text-xs text-gray-400">{t('ui.team_library_empty')}</p>
          )}
          {savedTeams.map(entry => (
            <div key={entry.id} role="group" aria-label={entry.name} className="rounded-lg border border-line bg-gray-800/60 p-3">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <span className="min-w-0 truncate text-sm font-medium text-gray-100">{entry.name}</span>
                <span className="shrink-0 text-xs text-gray-400">{formatDate(entry.savedAt)}</span>
              </div>
              <div className="grid grid-cols-6 gap-1 max-[721px]:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => <Posto key={i} slotKey={entry.slots?.[i]?.key} />)}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {/* Lontano dai «Carica», per non toccarlo per sbaglio; sul telefono va sotto. */}
                <button type="button" aria-label={t('ui.team_library_delete_named', { name: entry.name })} onClick={() => setDaEliminare(entry)}
                  className="mr-auto flex h-9 items-center gap-2 rounded-lg px-2 text-xs text-red-400 hover:bg-red-950/50 hover:text-red-300 max-[721px]:order-last max-[721px]:mr-0 max-[721px]:h-11 max-[721px]:basis-full max-[721px]:justify-center">
                  <IconaAzione d={ICONE.cestino} />
                  {t('ui.team_library_delete')}
                </button>
                {['team2', 'team1'].map(target => (
                  <button key={target} type="button" onClick={() => chiediCarica(entry, target)} className={`${bottone} ${colore(target)}`}>
                    {t(`ui.team_library_load_t${target === 'team1' ? 1 : 2}`)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </FinestraModale>

      {daCaricare && (
        <ConfermaModale
          titolo={t('ui.team_library_overwrite_ask', { n: daCaricare.target === 'team1' ? 1 : 2 })}
          testo={t('ui.team_library_overwrite_body', { name: daCaricare.entry.name })}
          azione={t('ui.team_library_overwrite_action')}
          onAnnulla={() => setDaCaricare(null)}
          onConferma={() => loadTeam(daCaricare.entry, daCaricare.target)}
        />
      )}

      {daEliminare && (
        <ConfermaModale
          titolo={t('ui.team_library_delete_ask', { name: daEliminare.name })}
          testo={t('ui.team_library_delete_body')}
          azione={t('ui.team_library_delete_action')}
          onAnnulla={() => setDaEliminare(null)}
          onConferma={elimina}
        />
      )}
    </>
  )
}
