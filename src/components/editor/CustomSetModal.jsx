// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

// Si apre solo con un clic su «Set personali»: sta in un file a parte per restare fuori dal primo scaricamento.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import pokemonData from '../../data/pokemon.json'
import { loadCustomSets, saveCustomSets } from '../../lib/setPersonali.js'
import FinestraModale from '../FinestraModale'

// ── Helpers formato anteprima ──────────────────────────────────────────────

const STAT_SHOWDOWN = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe']
const cap = s => s ? s.replace(/\b\w/g, c => c.toUpperCase()) : ''

function buildPreviewLines(slug, slot) {
  if (!slot) return []
  const displayName = pokemonData[slug]?.name || slug
  const lines = []
  const itemName = slot.item ? cap(slot.item) : null
  lines.push(itemName ? `${displayName} @ ${itemName}` : displayName)
  if (slot.ability) lines.push(`Ability: ${cap(slot.ability.replace(/-/g, ' '))}`)
  const sps = slot.sps || [0,0,0,0,0,0]
  const spParts = sps.map((v, i) => v > 0 ? `${v} ${STAT_SHOWDOWN[i]}` : null).filter(Boolean)
  if (spParts.length) lines.push(`SP: ${spParts.join(' / ')}`)
  if (slot.nature) lines.push(`${cap(slot.nature)} Nature`)
  ;(slot.moves || []).filter(Boolean).forEach(m => lines.push(`- ${cap(m)}`))
  return lines
}

// ── CustomSetModal ─────────────────────────────────────────────────────────
/**
 * Modal unificato per salvare e gestire i custom set di un Pokémon.
 *
 * Props:
 *   slug         — slug del Pokémon corrente
 *   currentSlot  — oggetto slot completo (per l'anteprima e il salvataggio)
 *   onClose      — callback chiusura
 *   onChanged    — callback chiamata dopo ogni salvataggio o eliminazione,
 *                  usata dal parent per ricaricare la lista
 */
export function CustomSetModal({ slug, currentSlot, onClose, onChanged }) {
  const { t } = useTranslation()

  // Stato salvataggio
  const [saveName, setSaveName]   = useState('')
  const [saveError, setSaveError] = useState('')
  const [saveFeedback, setSaveFeedback] = useState(false)

  // Lista set corrente (locale al modal, ricaricata da localStorage)
  const [sets, setSets] = useState(() => {
    const all = loadCustomSets()
    return (slug && all[slug]) || []
  })

  // Conferma eliminazione: id del set in attesa
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const previewLines = buildPreviewLines(slug, currentSlot)

  function handleSave() {
    const trimmed = saveName.trim()
    if (!trimmed) { setSaveError(t('ui.custom_set_name_empty')); return }
    setSaveError('')
    const all = loadCustomSets()
    const entry = {
      id: Date.now().toString(),
      label: trimmed,
      nature:  currentSlot?.nature  ?? null,
      item:    currentSlot?.item    ?? null,
      ability: currentSlot?.ability ?? null,
      sps:     currentSlot?.sps     ?? [0,0,0,0,0,0],
      moves:   currentSlot?.moves   ?? [null,null,null,null],
    }
    all[slug] = [...(all[slug] || []), entry]
    saveCustomSets(all)
    const updated = all[slug]
    setSets(updated)
    setSaveName('')
    setSaveFeedback(true)
    setTimeout(() => setSaveFeedback(false), 1500)
    onChanged(updated)
  }

  function handleDelete(id) {
    if (deleteConfirm === id) {
      const all = loadCustomSets()
      all[slug] = (all[slug] || []).filter(s => s.id !== id)
      saveCustomSets(all)
      const updated = all[slug] || []
      setSets(updated)
      setDeleteConfirm(null)
      onChanged(updated)
    } else {
      setDeleteConfirm(id)
    }
  }

  return (
    <FinestraModale nome={t('ui.custom_set_manage')} onChiudi={onClose} larghezza="max-w-sm">

        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-gray-700/60 shrink-0">
          <span className="text-sm font-semibold text-gray-200">
            ⚙ {t('ui.custom_set_manage')}
            {slug && (
              <span className="ml-2 text-xs font-normal text-amber-400">
                {pokemonData[slug]?.name || slug}
              </span>
            )}
          </span>
          <button type="button" aria-label={t('ui.close')} onClick={onClose} className="-my-2 -mr-2 grid size-11 place-items-center rounded-lg text-gray-400 hover:text-gray-200 text-lg leading-none">✕</button>
        </div>

        <div className="overflow-y-auto flex-1 p-4 space-y-4">

          {/* ── SEZIONE SALVA ─────────────────────────────────────── */}
          <div className="space-y-2">
            <p className="text-xs text-gray-400 uppercase tracking-[0.15em] font-semibold">
              {t('ui.custom_set_save_current')}
            </p>

            {/* Anteprima slot corrente in formato Showdown */}
            {previewLines.length > 0 && (
              <div className="bg-gray-800/60 rounded-lg px-3 py-2">
                {previewLines.map((line, i) => (
                  <p key={i} className={`text-xs font-mono leading-relaxed ${
                    i === 0 ? 'text-gray-200 font-semibold' : 'text-gray-400'
                  }`}>
                    {line}
                  </p>
                ))}
              </div>
            )}

            <label htmlFor="nome-set" className="block text-xs text-gray-400">{t('ui.custom_set_label')}</label>
            <div className="flex gap-2">
              <input
                id="nome-set" data-autofocus
                className="flex-1 bg-gray-800 text-gray-200 text-xs rounded px-2 py-1.5 border border-gray-600 focus:border-teal-500 placeholder-gray-500"
                placeholder={t('ui.custom_set_name')}
                value={saveName}
                onChange={e => { setSaveName(e.target.value); setSaveError('') }}
                onKeyDown={e => { if (e.key === 'Enter') handleSave() }}
              />
              <button
                onClick={handleSave}
                className={`shrink-0 text-xs px-3 py-1.5 rounded border font-medium transition-colors ${
                  saveFeedback
                    ? 'bg-green-800 border-green-600 text-green-200'
                    : 'bg-teal-700 hover:bg-teal-600 border-teal-600 text-white'
                }`}
              >
                {saveFeedback ? '✓' : t('ui.team_library_save')}
              </button>
            </div>
            {saveError && <p className="text-xs text-red-400">{saveError}</p>}
          </div>

          {/* ── SEZIONE LISTA ─────────────────────────────────────── */}
          {sets.length > 0 && (
            <>
              <div className="h-px bg-gray-700/60" />
              <div className="space-y-1.5">
                <p className="text-xs text-gray-400 uppercase tracking-[0.15em] font-semibold">
                  {t('ui.custom_set_manage')}
                </p>
                {sets.map(preset => (
                  <div
                    key={preset.id}
                    className="flex items-center gap-2 bg-gray-800/50 rounded-lg px-3 py-1.5 border border-gray-700/40"
                    onClick={() => { if (deleteConfirm === preset.id) setDeleteConfirm(null) }}
                  >
                    <span className="flex-1 text-xs text-amber-300 truncate" title={preset.label}>
                      ★ {preset.label}
                    </span>
                    <button
                      aria-label={t(deleteConfirm === preset.id ? 'ui.team_library_delete_confirm_named' : 'ui.team_library_delete_named', { name: preset.label })}
                      onClick={e => { e.stopPropagation(); handleDelete(preset.id) }}
                      className={`shrink-0 text-xs px-2 py-0.5 rounded border transition-colors ${
                        deleteConfirm === preset.id
                          ? 'bg-red-700 border-red-500 text-white'
                          : 'bg-gray-700 hover:bg-red-900/50 border-gray-600 text-red-400'
                      }`}
                    >
                      {deleteConfirm === preset.id ? t('ui.team_library_delete_confirm') : t('ui.team_library_delete')}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {sets.length === 0 && (
            <p className="text-xs text-gray-400 text-center py-2">{t('ui.team_library_empty')}</p>
          )}
        </div>
    </FinestraModale>
  )
}
