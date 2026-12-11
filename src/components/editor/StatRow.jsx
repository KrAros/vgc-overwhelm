// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useTranslation } from 'react-i18next'
import { calcStat } from '../../lib/stats.js'
import { STAT_NAMES, MAX_SP_PER_STAT } from '../../lib/rules.js'
import { statMostrata, stadiEffettivi, CAMPO_STADIO } from '../../lib/statMostrata.js'
import { NATURE_MODIFIERS } from '../../data/natures.js'

// ─── StatRow ─────────────────────────────────────────────────────────────────

/* Colore per statistica (PS, Atk, Def, SpA, SpD, Spe): nome e riempimento. */
const COLORI_STAT = ['#34d399', '#fb923c', '#facc15', '#60a5fa', '#a78bfa', '#f472b6']
/* Larghezze delle colonne di destra, condivise con la testata in `SlotEditor`. */
export const COL_NOME = 'w-[38px]'
export const COL_BASE = 'w-[26px] sm:w-[30px]'
export const COL_NAT = 'w-[16px] min-[400px]:w-[58px] sm:w-[68px]'
export const COL_SP = 'w-[64px]'
export const COL_TOT = 'min-w-[36px] sm:min-w-[42px]'
export const COL_BOOST = 'min-w-[40px] sm:min-w-[44px]'
export const COL_MOD = 'min-w-[30px] sm:min-w-[36px]'

/* Il range nativo resta (tastiera, nome accessibile) ma è trasparente e copre
   tutta la barra: resta solo il pallino bianco da 16 px, la pista la disegna
   il div sotto. */
const RANGE_SULLA_BARRA = 'cursore-sp absolute inset-x-0 top-[3px] w-full h-4 appearance-none bg-transparent outline-none'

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

  // Parte automatica dello stadio (abilità, es. Intimidate avversario) e stadio totale.
  const auto = statIdx ? Object.values(stadiEffettivi(slot, { meteo: weather, terreno: terrain, avversarioConIntimidate }))[statIdx - 1] - (slot?.[CAMPO_STADIO[statIdx]] || 0) : 0
  const stadio = (boostVal || 0) + auto

  const mod = NATURE_MODIFIERS[nature] ?? []
  const isBoost = mod[0] === statIdx && statIdx !== 0
  const isDrop  = mod[1] === statIdx && mod[0] !== 0

  const statColor  = isBoost ? 'text-red-400' : isDrop ? 'text-blue-400' : ''
  const coloreStadio = (v) => v > 0 ? 'text-green-400' : v < 0 ? 'text-red-400' : 'text-gray-400'
  const boostColor = coloreStadio(stadio)
  
  return (
    /* Flex come nel mockup approvato: nome, barra (flessibile), etichetta
       natura, pastiglia SP, totale, poi Boost e Mod. Su telefono colonne e
       passo scendono (la barra prende il resto, `min-w-0`). */
    <div className="flex items-center gap-1 sm:gap-2.5 min-h-[38px] text-sm [&>*]:shrink-0 text-gray-200">
      <span className={`${COL_NOME} font-medium`} style={{ color: COLORI_STAT[statIdx] }}>{STAT_NAMES[statIdx]}</span>
      <span className={`${COL_BASE} text-right tabular-nums text-gray-400`}>{base}</span>
      <div className="relative flex-1 min-w-0 h-[22px] rounded-md bg-gray-700 overflow-hidden has-[:focus-visible]:ring-2 ring-gray-100">
        <div className="h-full rounded-md opacity-90" style={{ width: `${Math.max(2, (sp / MAX_SP_PER_STAT) * 100)}%`, backgroundColor: COLORI_STAT[statIdx] }} />
        <span className="pointer-events-none absolute inset-0" style={{ background: 'repeating-linear-gradient(to right,#0000 0 calc(15.625% - 1px),#0b1220aa 0 15.625%),repeating-linear-gradient(to right,#0000 0 calc(3.125% - 1px),#0b122099 0 3.125%) bottom/100% 5px no-repeat' }} />
        <input
          type="range" min="0" max={MAX_SP_PER_STAT} value={sp}
          aria-label={nome('sp_slider')}
          onChange={e => onSpChange(parseInt(e.target.value))}
          className={RANGE_SULLA_BARRA}
        />
      </div>
      <span className={`${COL_NAT} text-center text-xs font-medium whitespace-nowrap ${isBoost ? 'text-red-400' : 'text-blue-400'}`}>
        {(isBoost || isDrop) && <>{isBoost ? '▲' : '▼'}<span className="hidden min-[400px]:inline">{isBoost ? ' +10%' : ' −10%'}</span></>}
      </span>
      <label className={`flex items-center justify-center gap-1 ${COL_SP} h-[30px] rounded-lg border-[1.5px] has-[:focus-visible]:border-brace! ${sp > 0 ? 'bg-brace/12 border-brace/60' : 'border-[#374151]'}`}>
        <span className={`text-xs font-medium ${sp > 0 ? 'text-brace' : 'text-gray-400'}`}>SP</span>
        <input
          type="number" min="0" max={MAX_SP_PER_STAT} value={sp}
          aria-label={nome('sp_value')}
          onChange={e => onSpChange(Math.min(MAX_SP_PER_STAT, Math.max(0, parseInt(e.target.value) || 0)))}
          className={`senza-anello w-[28px] bg-transparent p-0 text-center text-base sm:text-sm font-medium outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${sp > 0 ? 'text-cyan-50' : 'text-gray-400'}`}
        />
      </label>
      <span className={`${COL_TOT} text-right text-[17px] font-medium ${statColor}`}>{finalStat}</span>
      {statIdx ? (
        <>
          <select
            value={boostVal}
            aria-label={nome('stage')}
            title={auto ? `${t('editor.stage_auto')} ${auto > 0 ? '+' : ''}${auto}` : undefined}
            onChange={e => onBoostChange(parseInt(e.target.value))}
            className={`${COL_BOOST} h-[30px] appearance-none bg-transparent hover:bg-gray-700 focus:bg-gray-700 rounded-md border border-transparent outline-none focus:border-brace text-center ${boostColor}`}
          >
            {/* Il colore sta sulla voce: senza, tutte prendono quello del valore scelto. */}
            {Array.from({ length: 13 }, (_, i) => i - 6).map(v => (
              <option key={v} className={coloreStadio(v === boostVal ? stadio : v)} value={v}>{(w => w > 0 ? `+${w}` : w || '—')(v === boostVal ? stadio : v)}</option>
            ))}
          </select>
          <span className={`${COL_MOD} text-center ${boostedStat ? (alzata ? 'text-green-400' : 'text-red-400') : 'text-gray-400'}`}>
            {boostedStat ?? '—'}
          </span>
        </>
      ) : (
        /* La riga HP non ha stadio: due celle vuote tengono le colonne. */
        <><span className={COL_BOOST} /><span className={COL_MOD} /></>
      )}
    </div>
  )
}
