// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useTranslation } from 'react-i18next'
import { calcStat } from '../../lib/stats.js'
import { STAT_NAMES, MAX_SP_PER_STAT } from '../../lib/rules.js'
import { statMostrata } from '../../lib/statMostrata.js'
import { NATURE_MODIFIERS } from '../../data/natures.js'

// ─── StatRow ─────────────────────────────────────────────────────────────────

/* Traccia scura con la parte a sinistra del pallino teal: --p (la percentuale
   di SP) alimenta il gradiente in Chromium; Firefox ha `-moz-range-progress`. */
const PISTA_CURSORE = [
  '[&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full',
  '[&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,#2dd4bf_var(--p),#374151_var(--p))]',
  '[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:-mt-1.5',
  '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-teal-400',
  '[&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-gray-700',
  '[&::-moz-range-progress]:h-1 [&::-moz-range-progress]:rounded-full [&::-moz-range-progress]:bg-teal-400',
  '[&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-teal-400',
].join(' ')

export default function StatRow({
  statIdx, base, sp, level, nature, boostVal, onSpChange, onBoostChange, slot,
  weather, terrain, tailwindActive = false, avversarioConIntimidate = false }) {
  const { t } = useTranslation()
  const finalStat = calcStat(base, sp, level, nature, statIdx)

  /* I tre controlli di questa riga avevano ZERO nome accessibile, e con sei
     statistiche per due squadre fanno trentasei nodi su cinquanta. Il nome
     porta dentro la sigla della statistica, altrimenti uno screen reader legge
     dodici cursori identici. La sigla resta in inglese: è una decisione
     dichiarata del progetto. */
  const nome = (chiave) => t(`aria.${chiave}`, { stat: STAT_NAMES[statIdx] })

  /* ─── LA COLONNA «MOD» NON SI CALCOLA PIÙ QUI ────────────────────────────

     Qui c'erano tre righe che applicavano il ×2 delle abilità meteo e quello
     di Tailwind, e basta. Sapevano meno di quanto sapesse l'app: a due
     centimetri di distanza `calcEffectiveSpe` conosceva anche lo Choice
     Scarf, l'Iron Ball, il Macho Brace, Surge Surfer e il ×1.5 del paradosso,
     e sullo stesso Pokémon nella stessa schermata i due numeri divergevano.

     E non mostravano NESSUNO dei potenziamenti che non riguardano la
     Velocità: Huge Power, Fur Coat, Gorilla Tactics, il ×1.3 delle abilità
     paradosso, il +1 di Rapidascesa quando ha messo KO, l'Intrepid Sword.
     Tutta roba che il motore applica al danno senza che il numero comparisse
     da nessuna parte.

     Adesso la risposta la dà `statMostrata`, che è una sola e vale per tutte
     e sei le righe. La regola è di Simone: di un'abilità che potenzia una
     statistica si deve SEMPRE poter leggere il nuovo valore. */
  const { effettiva, modificata } = statMostrata(slot, statIdx, {
    meteo: weather, terreno: terrain, tailwind: tailwindActive, livello: level,
    // Serve a Rattled: e' lo stesso booleano che il riquadro usa per Defiant,
    // Contrary e Competitive, e viene da `SlotEditor`, che vede la squadra
    // avversaria. Senza, la colonna «Mod» resterebbe l'unico posto in cui
    // Rattled non si vede.
    avversarioConIntimidate,
  })
  const boostedStat = modificata ? effettiva : null
  const alzata = modificata && effettiva > finalStat

  const mod = nature && NATURE_MODIFIERS[nature]
  const isBoost = mod && mod[0] !== 0 && mod[0] === statIdx
  const isDrop  = mod && mod[0] !== 0 && mod[1] === statIdx

  const statColor  = isBoost ? 'text-red-400' : isDrop ? 'text-blue-400' : 'text-gray-200'
  const boostColor = boostVal > 0 ? 'text-green-400' : boostVal < 0 ? 'text-red-400' : 'text-gray-400'
  const hasBoost = statIdx !== 0

  return (
    /* Griglia a 7 colonne, la stessa della testata in `SlotEditor` e del mockup
       approvato: Stat, Base, cursore, SP, Tot, Boost, Mod. Su telefono (sotto
       `sm`) le colonne fisse sono più strette e il passo scende a 4 px; il
       cursore prende il resto (`1fr`) e `min-w-0` gli permette di scendere
       sotto i ~129 px intrinseci di un range, che senza farebbero sbordare la
       pagina. Lo stadio resta sulla stessa riga della statistica: su telefono
       separarli non faceva capire a cosa appartenessero. */
    <div className="grid grid-cols-[30px_28px_minmax(0,1fr)_44px_36px_40px_30px] sm:grid-cols-[36px_32px_minmax(0,1fr)_52px_40px_44px_36px] items-center gap-1 sm:gap-2 min-h-9 text-sm text-gray-200">
      <span>{STAT_NAMES[statIdx]}</span>
      <span>{base}</span>
      <div className="flex items-center gap-2 min-w-0 text-xs text-gray-400 whitespace-nowrap">
        <input
          type="range" min="0" max={MAX_SP_PER_STAT} value={sp}
          aria-label={nome('sp_slider')}
          onChange={e => onSpChange(parseInt(e.target.value))}
          style={{ '--p': `${(sp / MAX_SP_PER_STAT) * 100}%` }}
          className={`w-full min-w-0 m-0.5 h-4 appearance-none bg-transparent cursor-pointer ${PISTA_CURSORE}`}
        />
        {(isBoost || isDrop) && (
          <span className={`font-semibold ${isBoost ? 'text-red-400' : 'text-blue-400'}`}>
            {isBoost ? '▲' : '▼'}<span className="hidden min-[400px]:inline">{isBoost ? ' +10%' : ' −10%'}</span>
          </span>
        )}
      </div>
      <input
        type="number" min="0" max={MAX_SP_PER_STAT} value={sp}
        aria-label={nome('sp_value')}
        onChange={e => onSpChange(Math.min(MAX_SP_PER_STAT, Math.max(0, parseInt(e.target.value) || 0)))}
        className="w-full h-[30px] bg-transparent hover:bg-gray-700 focus:bg-gray-700 text-gray-200 text-sm rounded-md p-0 outline-none focus-visible:ring-2 focus-visible:ring-teal-400 text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <span className={`font-semibold text-center ${statColor}`}>{finalStat}</span>
      {hasBoost ? (
        <>
          <select
            value={boostVal}
            aria-label={nome('stage')}
            onChange={e => onBoostChange(parseInt(e.target.value))}
            className={`w-11 h-[30px] appearance-none bg-transparent hover:bg-gray-700 focus:bg-gray-700 text-sm rounded-md px-0.5 outline-none focus-visible:ring-2 focus-visible:ring-teal-400 text-center cursor-pointer ${boostColor}`}
          >
            {[-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6].map(v => (
              <option key={v} value={v}>{v > 0 ? `+${v}` : v === 0 ? '—' : v}</option>
            ))}
          </select>
          <span className={`text-center ${boostedStat ? (alzata ? 'text-green-400' : 'text-red-400') : 'text-gray-400'}`}>
            {boostedStat ?? '—'}
          </span>
        </>
      ) : (
        /* La riga HP non ha stadio: due celle vuote tengono le colonne. */
        <><span /><span /></>
      )}
    </div>
  )
}
