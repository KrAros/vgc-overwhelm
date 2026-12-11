// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { spriteUrl, fallbackSpriteUrl } from '../../utils/sprite'
import { useTranslation } from 'react-i18next'
import { parseShowdownPaste } from '../../utils/showdownIO.js'
import { useState } from 'react'
import useCalcStore from '../../store/useCalcStore'
import { bottoneAnnulla, bottonePrincipale } from './barraAzioni.js'

// ─── ImportModal (inline nello slot) ─────────────────────────────────────────
/**
 * Textarea inline che appare sotto i bottoni quando si clicca Importa.
 * Parsa un singolo blocco Showdown e popola lo slot corrente.
 */
export function ImportModal({ team, index, onClose, alwaysOpen = false }) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const [warnings, setWarnings] = useState([])

  const setPokemon     = useCalcStore(s => s.setPokemon)
  const setSPs         = useCalcStore(s => s.setSPs)
  const setNature      = useCalcStore(s => s.setNature)
  const setAbility     = useCalcStore(s => s.setAbility)
  const setItem        = useCalcStore(s => s.setItem)
  const setMove        = useCalcStore(s => s.setMove)

  /**
   * ─── UN SOLO POKÉMON È UNA SQUADRA DA UNO ─────────────────────────────────
   *
   * Fino alla sessione CC questo pulsante passava da `showdownToSlot`, che era
   * una SECONDA implementazione completa dell'import — con la sua conversione
   * dei numeri, la sua ricerca dei nomi, le sue regole. Nata sei giorni dopo
   * l'altra e aggiornata un terzo delle volte (3 commit contro 8).
   *
   * Il prezzo, misurato prima di toglierla: «Mega Scolipede», «Rotom (Wash)» e
   * «Alolan Raichu» non li trovava — è la correzione della sessione W che non
   * ha mai ricevuto — e su `EVs: 252/4/252` scriveva 4 SP invece di 1, che è il
   * difetto che la sessione L aveva chiuso nell'altro parser.
   *
   * `parseShowdownPaste` restituisce una lista: qui se ne prende il primo.
   *
   * I warning cambiano forma: quelli della squadra portano il prefisso
   * «Slot N:», che per un Pokémon solo non dice niente. Si toglie qui, dove si
   * sa che il blocco è uno solo, invece di far conoscere il caso al parser.
   */
  function handleImport() {
    const { pokemon, warnings } = parseShowdownPaste(text)
    const slot = pokemon[0] ?? null
    const w = warnings.map(x => x.replace(/^Slot \d+:\s*/, ''))
    setWarnings(w)
    if (!slot) return

    setPokemon(team, index, slot.key)
    setSPs(team, index, slot.sps)
    if (slot.nature)  setNature(team, index, slot.nature)
    if (slot.ability) setAbility(team, index, slot.ability)
    if (slot.item)    setItem(team, index, slot.item)
    slot.moves.forEach((m, mi) => { if (m) setMove(team, index, mi, m) })

    if (w.length === 0) onClose()
  }

  return (
    <div className={alwaysOpen ? '' : 'my-3 p-3 bg-gray-900 rounded-lg border border-line'}>
      <textarea
        autoFocus={!alwaysOpen}
        className="w-full h-36 bg-gray-800 text-gray-200 text-xs font-mono p-2 rounded-lg border border-gray-700 resize-none outline-none focus:border-brace"
        placeholder={t("ui.import_paste_single")}
        value={text}
        onChange={e => setText(e.target.value)}
      />
      {warnings.map((w, i) => (
        <p key={i} className="mt-1.5 text-xs text-yellow-400">⚠ {w}</p>
      ))}
      <div className="mt-2 flex justify-end gap-2">
        {!alwaysOpen && (
          <button type="button" onClick={onClose} className={bottoneAnnulla}>
            {t('ui.cancel')}
          </button>
        )}
        <button type="button" onClick={handleImport} className={bottonePrincipale}>
          {t('ui.import')}
        </button>
      </div>
    </div>
  )
}

// ─── DuplicateModal ───────────────────────────────────────────────────────────
/**
 * Mostra un selettore di slot solo quando tutti e 6 i posti del team sono occupati.
 * In caso contrario duplica direttamente nel primo slot libero dopo l'attuale.
 */
export function DuplicateModal({ team, sourceIndex, onClose }) {
  const { t } = useTranslation()
  const teamData   = useCalcStore(s => s[team])
  const setTeamFn  = useCalcStore(s => s.setTeam)

  // Trova il primo slot libero dopo sourceIndex
  const nextEmpty = (() => {
    for (let i = sourceIndex + 1; i < 6; i++) {
      if (!teamData[i]?.key) return i
    }
    return null
  })()

  function duplicateTo(targetIndex) {
    const source = teamData[sourceIndex]
    if (!source) return
    const newTeam = teamData.map((slot, i) =>
      i === targetIndex ? { ...source } : slot
    )
    setTeamFn(team, newTeam)
    onClose()
  }

  // Slot libero trovato → duplica subito senza mostrare UI
  if (nextEmpty !== null) {
    duplicateTo(nextEmpty)
    return null
  }

  // Tutti gli slot occupati → chiedi dove sovrascrivere
  return (
    <div className="my-3 mx-1 p-3 bg-gray-900 rounded border border-gray-700">
      <p className="text-xs text-gray-400 mb-2">{t('editor.all_slots_full')}</p>
      {/* A tutta larghezza: 5 colonne, 3 sul telefono. */}
      <div className="grid grid-cols-5 max-[721px]:grid-cols-3 gap-1">
        {teamData.map((slot, i) => {
          if (i === sourceIndex) return null
          const name = slot?.key ? slot.key.split('-')[0] : `P${i+1}`
          const sprite = slot?.key ? spriteUrl(slot.key) : null
          return (
            <button
              key={i}
              onClick={() => duplicateTo(i)}
              className="flex min-w-0 flex-col items-center gap-0.5 py-2 rounded bg-gray-700 hover:bg-gray-600 border border-gray-600 transition-colors"
            >
              {sprite && (
                <img src={sprite} alt={name} className="w-8 h-8 object-contain"
                  onError={e => { const fb = fallbackSpriteUrl(slot.key); if (fb && e.target.src !== fb) e.target.src = fb; else e.target.style.display = 'none' }} />
              )}
              <span className="max-w-full truncate text-xs text-gray-300 capitalize">{name}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex justify-end">
        <button
          onClick={onClose}
          className="h-9 max-[721px]:h-11 w-28 max-[721px]:w-full rounded-lg border border-line text-xs text-gray-400 hover:bg-gray-700 hover:text-gray-100"
        >
          {t('ui.cancel')}
        </button>
      </div>
    </div>
  )
}