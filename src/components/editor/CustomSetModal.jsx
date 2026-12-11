// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

// Si apre solo con un clic su «Set personali»: sta in un file a parte per restare fuori dal primo scaricamento.
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import pokemonData from '../../data/pokemon.json'
import { loadCustomSets, saveCustomSets } from '../../lib/setPersonali.js'
import FinestraModale from '../FinestraModale'
import ConfermaModale from '../ConfermaModale.jsx'
import { ICONE, bottoneAnnulla, bottonePrincipale } from './barraAzioni.js'
import useCalcStore from '../../store/useCalcStore'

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
  const mostraAvviso = useCalcStore(s => s.mostraAvviso)

  // Lista set corrente (locale al modal, ricaricata da localStorage)
  const [sets, setSets] = useState(() => {
    const all = loadCustomSets()
    return (slug && all[slug]) || []
  })

  // Il set in attesa di conferma prima di essere eliminato
  const [daEliminare, setDaEliminare] = useState(null)
  const campoNome = useRef(null)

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
    mostraAvviso(t('ui.custom_set_saved', { name: trimmed }))
    onChanged(updated)
  }

  function elimina() {
    const all = loadCustomSets()
    all[slug] = (all[slug] || []).filter(s => s.id !== daEliminare.id)
    saveCustomSets(all)
    const updated = all[slug]
    setSets(updated)
    setDaEliminare(null)
    onChanged(updated)
    // Il bottone che aveva il focus sparisce con la riga: si torna al campo, così Esc funziona ancora.
    requestAnimationFrame(() => campoNome.current?.focus())
  }

  return (
    <>
    <FinestraModale nome={t('ui.custom_set_manage')} onChiudi={onClose} larghezza="max-w-sm">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-line py-1 pl-4 pr-1 shrink-0">
          <span className="text-sm font-medium text-gray-200">
            {/* Appunti, disegnati come l'icona del titolo della Libreria (14 px, tratto 2). */}
            <svg className="mr-2 inline w-3.5 h-3.5 align-[-2px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d={ICONE.appunti} />
            </svg>
            {t('ui.custom_set_manage')}
            {slug && (
              <span className="ml-2 text-xs font-normal text-amber-400">
                {pokemonData[slug]?.name || slug}
              </span>
            )}
          </span>
          <button type="button" aria-label={t('ui.close')} onClick={onClose} className="grid size-11 shrink-0 place-items-center rounded-lg text-gray-400 hover:text-gray-200">✕</button>
        </div>

        <div className="overflow-y-auto flex-1 p-4 space-y-4">

          {/* ── SEZIONE SALVA ─────────────────────────────────────── */}
          <div className="space-y-2">
            <p className="text-xs text-gray-400">
              {t('ui.custom_set_save_current')}
            </p>

            {/* Anteprima slot corrente in formato Showdown */}
            {previewLines.length > 0 && (
              <div className="rounded-lg border border-line bg-gray-800/60 px-3 py-2">
                {previewLines.map((line, i) => (
                  <p key={i} className={`text-xs font-mono leading-relaxed ${
                    i === 0 ? 'text-gray-200 font-medium' : 'text-gray-400'
                  }`}>
                    {line}
                  </p>
                ))}
              </div>
            )}

            <label htmlFor="nome-set" className="block text-xs text-gray-400">{t('ui.custom_set_label')}</label>
            <input
              id="nome-set" data-autofocus ref={campoNome}
              className="w-full h-9 max-[721px]:h-11 bg-gray-800 text-gray-200 text-xs rounded-lg px-2 border border-gray-600 focus:border-brace placeholder-gray-400"
              placeholder={t('ui.custom_set_name')}
              value={saveName}
              onChange={e => { setSaveName(e.target.value); setSaveError('') }}
              onKeyDown={e => { if (e.key === 'Enter') handleSave() }}
            />
            {saveError && <p className="text-xs text-red-400">{saveError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={onClose} className={bottoneAnnulla}>{t('ui.cancel')}</button>
              <button type="button" onClick={handleSave} className={bottonePrincipale}>{t('ui.custom_set_save')}</button>
            </div>
          </div>

          {/* ── SEZIONE LISTA ─────────────────────────────────────── */}
          {sets.length > 0 && (
            <>
              <div className="h-px bg-gray-700/60" />
              <div className="space-y-1.5">
                <p className="text-xs text-gray-400">
                  {t('ui.custom_set_manage')}
                </p>
                {sets.map(preset => (
                  <div
                    key={preset.id}
                    className="flex items-center gap-2 bg-gray-800/50 rounded-lg px-3 py-1.5 border border-line"
                  >
                    <span className="flex-1 text-xs text-amber-300 truncate" title={preset.label}>
                      ★ {preset.label}
                    </span>
                    <button
                      type="button"
                      aria-label={t('ui.team_library_delete_named', { name: preset.label })}
                      onClick={() => setDaEliminare(preset)}
                      // Come «Elimina» della Libreria: senza riempimento grigio, il rosso passa 4,5:1.
                      className="shrink-0 text-xs px-2 py-0.5 rounded-lg border border-line hover:bg-red-900/50 text-red-400 transition-colors"
                    >
                      {t('ui.team_library_delete')}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {sets.length === 0 && (
            <p className="text-xs text-gray-400 text-center py-2">{t('ui.custom_set_empty')}</p>
          )}
        </div>
    </FinestraModale>

    {daEliminare && (
      <ConfermaModale
        titolo={t('ui.custom_set_delete_ask', { name: daEliminare.label })}
        testo={t('ui.custom_set_delete_body')}
        azione={t('ui.custom_set_delete_action')}
        onAnnulla={() => setDaEliminare(null)}
        onConferma={elimina}
      />
    )}
    </>
  )
}
