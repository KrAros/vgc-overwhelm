// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useTranslation } from 'react-i18next'
import { calcStat } from '../../lib/stats.js'
import { STAT_NAMES, MAX_SP_PER_STAT } from '../../lib/rules.js'
import { statMostrata } from '../../lib/statMostrata.js'
import { NATURE_MODIFIERS } from '../../data/natures.js'

// ─── StatRow ─────────────────────────────────────────────────────────────────

/* Colore per statistica (PS, Atk, Def, SpA, SpD, Spe): nome e riempimento. */
const COLORI_STAT = ['#34d399', '#fb923c', '#facc15', '#60a5fa', '#a78bfa', '#f472b6']
/* Larghezze delle colonne di destra, condivise con la testata in `SlotEditor`. */
export const COL_TOT = 'min-w-[36px] sm:min-w-[42px]'
export const COL_BOOST = 'min-w-[40px] sm:min-w-[44px]'
export const COL_MOD = 'min-w-[30px] sm:min-w-[36px]'

/* Il range nativo resta (tastiera, nome accessibile) ma è trasparente e copre
   tutta la barra: resta solo il pallino bianco da 16 px, la pista la disegna
   il div sotto. */
const RANGE_SULLA_BARRA = [
  'absolute inset-0 size-full m-0 appearance-none bg-transparent outline-none',
  '[&::-webkit-slider-runnable-track]:h-[22px]',
  ...['-webkit-slider-thumb', '-moz-range-thumb'].map(x => `[&::${x}]:size-[16px] [&::${x}]:rounded-full [&::${x}]:bg-white [&::${x}]:border-0 [&::${x}]:shadow-[0_0_0_2px_#0b1220]`),
  '[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:mt-[3px]',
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
    /* Flex come nel mockup approvato: nome, barra (flessibile), etichetta
       natura, pastiglia SP, totale, poi Boost e Mod. Su telefono colonne e
       passo scendono (la barra prende il resto, `min-w-0`). */
    <div className="flex items-center gap-1 sm:gap-2.5 min-h-[38px] text-sm [&>*]:shrink-0 text-gray-200">
      <span className="min-w-[30px] sm:min-w-[34px] font-semibold" style={{ color: COLORI_STAT[statIdx] }}>{STAT_NAMES[statIdx]}</span>
      <div className="relative flex-1 min-w-0 h-[22px] rounded-md bg-[#374151] overflow-hidden has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-300">
        <div className="h-full rounded-md opacity-90" style={{ width: `${Math.max(2, (sp / MAX_SP_PER_STAT) * 100)}%`, backgroundColor: COLORI_STAT[statIdx] }} />
        <span className="pointer-events-none absolute left-2 top-0.5 z-10 px-1.5 rounded bg-[#0b1220]/80 text-xs leading-[18px] font-semibold text-gray-100 whitespace-nowrap lowercase">
          {t('report.base')} {base}
        </span>
        <input
          type="range" min="0" max={MAX_SP_PER_STAT} value={sp}
          aria-label={nome('sp_slider')}
          onChange={e => onSpChange(parseInt(e.target.value))}
          className={RANGE_SULLA_BARRA}
        />
      </div>
      <span className={`w-[16px] min-[400px]:w-[58px] text-right text-xs font-semibold whitespace-nowrap ${isBoost ? 'text-red-400' : 'text-blue-400'}`}>
        {(isBoost || isDrop) && <>{isBoost ? '▲' : '▼'}<span className="hidden min-[400px]:inline">{isBoost ? ' +10%' : ' −10%'}</span></>}
      </span>
      <label className={`relative flex items-center justify-center w-[56px] h-[30px] rounded-full cursor-text has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-white ${sp > 0 ? 'bg-[#2dd4bf] text-[#06231f]' : 'bg-[#374151] text-gray-300'}`}>
        <input
          type="number" min="0" max={MAX_SP_PER_STAT} value={sp}
          aria-label={nome('sp_value')}
          onChange={e => onSpChange(Math.min(MAX_SP_PER_STAT, Math.max(0, parseInt(e.target.value) || 0)))}
          className="w-[26px] bg-transparent p-0 text-right text-base font-semibold text-inherit outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span className="text-xs font-semibold opacity-80">/{MAX_SP_PER_STAT}</span>
      </label>
      <span className={`${COL_TOT} text-right text-[17px] font-semibold ${statColor}`}>{finalStat}</span>
      {hasBoost ? (
        <>
          <select
            value={boostVal}
            aria-label={nome('stage')}
            onChange={e => onBoostChange(parseInt(e.target.value))}
            className={`${COL_BOOST} h-[30px] appearance-none bg-transparent hover:bg-gray-700 focus:bg-gray-700 text-sm rounded-md px-0.5 outline-none focus-visible:ring-2 focus-visible:ring-teal-400 text-center cursor-pointer ${boostColor}`}
          >
            {[-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6].map(v => (
              <option key={v} value={v}>{v > 0 ? `+${v}` : v === 0 ? '—' : v}</option>
            ))}
          </select>
          <span className={`${COL_MOD} text-center ${boostedStat ? (alzata ? 'text-green-400' : 'text-red-400') : 'text-gray-400'}`}>
            {boostedStat ?? '—'}
          </span>
        </>
      ) : (
        /* La riga HP non ha stadio: due celle vuote tengono le colonne. */
        <><span className={`${COL_BOOST}`} /><span className={`${COL_MOD}`} /></>
      )}
    </div>
  )
}
