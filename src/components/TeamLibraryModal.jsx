// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import FinestraModale from './FinestraModale'
import { spriteUrl, fallbackSpriteUrl } from '../utils/sprite'

// ── Costanti localStorage ──────────────────────────────────────────────────
const LS_SAVED_TEAMS = 'sixth_ember_saved_teams'
const MAX_SAVED_TEAMS = 20

// ── Helpers localStorage per team salvati ──────────────────────────────────

function loadSavedTeams() {
  try {
    const raw = localStorage.getItem(LS_SAVED_TEAMS)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function persistSavedTeams(teams) {
  try {
    localStorage.setItem(LS_SAVED_TEAMS, JSON.stringify(teams))
  } catch { /* storage pieno */ }
}

// ── Normalizzazione nome Pokémon → slug ────────────────────────────────────
// Usata in Feature 3 (import da nomi)

// Copia dell'icona di ControlBar: importarla da lì riporterebbe questo file nel bundle d'ingresso.
const IconLibrary = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
  </svg>
)

// ── TeamLibraryModal ───────────────────────────────────────────────────────
/**
 * Modal overlay per la libreria team.
 *
 * ARCHITETTURA:
 * - Lo stato dei team salvati (savedTeams) è locale al modal: viene caricato
 *   da localStorage all'apertura e riscritto ad ogni modifica.
 * - Non usiamo Zustand per i team salvati perché non serve reattività
 *   cross-component: bastano localStorage + stato locale.
 * - La conferma di eliminazione è inline (deleteConfirm = id del team da
 *   eliminare). Un secondo click sul bottone elimina, un click altrove annulla.
 */
export default function TeamLibraryModal({ onClose, team1, team2, setTeam }) {
  const { t } = useTranslation()

  const [savedTeams, setSavedTeams]       = useState(() => loadSavedTeams())
  const [nameT1, setNameT1]               = useState('')
  const [nameT2, setNameT2]               = useState('')
  const [errorT1, setErrorT1]             = useState('')
  const [errorT2, setErrorT2]             = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(null) // id team in attesa conferma
  const [feedback, setFeedback]           = useState('')

  const flash = (msg) => { setFeedback(msg); setTimeout(() => setFeedback(''), 1800) }

  function saveTeam(slots, name, setName, setError) {
    const trimmed = name.trim()
    if (!trimmed) { setError(t('ui.team_library_name_empty')); return }
    if (trimmed.length > 40) { setError(t('ui.team_library_name_too_long')); return }
    if (savedTeams.length >= MAX_SAVED_TEAMS) { setError(t('ui.team_library_limit')); return }
    setError('')
    const entry = {
      id: Date.now().toString(),
      name: trimmed,
      slots,
      savedAt: new Date().toISOString(),
    }
    const updated = [...savedTeams, entry]
    setSavedTeams(updated)
    persistSavedTeams(updated)
    setName('')
    flash(t('ui.team_library_saved'))
  }

  function deleteTeam(id) {
    if (deleteConfirm === id) {
      const updated = savedTeams.filter(t => t.id !== id)
      setSavedTeams(updated)
      persistSavedTeams(updated)
      setDeleteConfirm(null)
    } else {
      setDeleteConfirm(id)
    }
  }

  function loadTeam(entry, target) {
    setTeam(target, entry.slots)
    flash(t('ui.team_library_loaded'))
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: '2-digit' })
    } catch { return '' }
  }

  // Componente sprite mini (24px) con fallback
  function MiniSprite({ slotKey }) {
    const [err, setErr] = useState(false)
    if (!slotKey) return <div className="w-6 h-6 rounded-md bg-gray-700/50" />
    const src = err ? fallbackSpriteUrl(slotKey) : spriteUrl(slotKey)
    return (
      <img
        src={src}
        alt={slotKey}
        onError={() => setErr(true)}
        className="w-6 h-6 object-contain"
      />
    )
  }

  return (
    <FinestraModale nome={t('ui.team_library')} onChiudi={onClose}>

        {/* Header modal */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-line shrink-0">
          <span className="text-sm font-medium text-gray-200 flex items-center gap-2">
            <IconLibrary />
            {t('ui.team_library')}
          </span>
          {feedback && <span className="text-xs text-green-400">{feedback}</span>}
          <button type="button" aria-label={t('ui.close')} onClick={onClose} className="-my-2 -mr-2 grid size-11 place-items-center rounded-lg text-gray-400 hover:text-gray-200 text-lg leading-none">✕</button>
        </div>

        <div className="overflow-y-auto flex-1 p-4 space-y-4">

          {/* ── SEZIONE SALVA ─────────────────────────────────────── */}
          <div className="space-y-2">
            {/* Salva Team 1 */}
            <label htmlFor="nome-team1" className="block text-xs text-gray-400">{t('ui.team_library_label_t1')}</label>
            <div className="flex gap-2 items-start">
              <input
                id="nome-team1" data-autofocus
                className="flex-1 bg-gray-800 text-gray-200 text-xs rounded-lg px-2 py-1.5 border border-gray-600 focus:border-brace placeholder-gray-400"
                placeholder={t('ui.team_library_name')}
                maxLength={40}
                value={nameT1}
                onChange={e => { setNameT1(e.target.value); setErrorT1('') }}
              />
              <button
                onClick={() => saveTeam(team1, nameT1, setNameT1, setErrorT1)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-brace/15 hover:bg-brace/25 border border-brace/50 text-brace whitespace-nowrap shrink-0"
              >
                {t('ui.team_library_save_t1')}
              </button>
            </div>
            {errorT1 && <p className="text-xs text-red-400">{errorT1}</p>}

            {/* Salva Team 2 */}
            <label htmlFor="nome-team2" className="block text-xs text-gray-400">{t('ui.team_library_label_t2')}</label>
            <div className="flex gap-2 items-start">
              <input
                id="nome-team2"
                className="flex-1 bg-gray-800 text-gray-200 text-xs rounded-lg px-2 py-1.5 border border-gray-600 focus:border-brace placeholder-gray-400"
                placeholder={t('ui.team_library_name')}
                maxLength={40}
                value={nameT2}
                onChange={e => { setNameT2(e.target.value); setErrorT2('') }}
              />
              <button
                onClick={() => saveTeam(team2, nameT2, setNameT2, setErrorT2)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-brace/15 hover:bg-brace/25 border border-brace/50 text-brace whitespace-nowrap shrink-0"
              >
                {t('ui.team_library_save_t2')}
              </button>
            </div>
            {errorT2 && <p className="text-xs text-red-400">{errorT2}</p>}
          </div>

          <div className="h-px bg-gray-700/60" />

          {/* ── SEZIONE CARICA ─────────────────────────────────────── */}
          {savedTeams.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">{t('ui.team_library_empty')}</p>
          ) : (
            <div className="space-y-2">
              {savedTeams.map(entry => (
                <div
                  key={entry.id}
                  className="bg-gray-800/60 rounded-lg border border-line px-3 py-2"
                  onClick={() => { if (deleteConfirm === entry.id) setDeleteConfirm(null) }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                    <div>
                      <span className="text-xs font-medium text-gray-200">{entry.name}</span>
                      <span className="text-xs text-gray-400 ml-2">{formatDate(entry.savedAt)}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={e => { e.stopPropagation(); loadTeam(entry, 'team1') }}
                        className="text-xs px-2 py-1 rounded-lg border border-line hover:bg-brace/15 text-brace whitespace-nowrap"
                      >
                        {t('ui.team_library_load_t1')}
                      </button>
                      <button
                        onClick={e => { e.stopPropagation(); loadTeam(entry, 'team2') }}
                        className="text-xs px-2 py-1 rounded-lg border border-line hover:bg-brace/15 text-brace whitespace-nowrap"
                      >
                        {t('ui.team_library_load_t2')}
                      </button>
                      <button
                        onClick={e => { e.stopPropagation(); deleteTeam(entry.id) }}
                        // «Elimina» senza riempimento grigio: il rosso su gray-700 era 3,9:1, sulla card 6,1:1.
                        className={`text-xs px-2 py-1 rounded-lg border transition-colors ${
                          deleteConfirm === entry.id
                            ? 'bg-red-700 border-red-500 text-white'
                            : 'border-line hover:bg-red-900/50 text-red-400'
                        }`}
                      >
                        {deleteConfirm === entry.id
                          ? t('ui.team_library_delete_confirm')
                          : t('ui.team_library_delete')}
                      </button>
                    </div>
                  </div>
                  {/* 6 sprite mini */}
                  <div className="flex gap-1">
                    {(entry.slots || []).map((slot, i) => (
                      <MiniSprite key={i} slotKey={slot?.key} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
    </FinestraModale>
  )
}
