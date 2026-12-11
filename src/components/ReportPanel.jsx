// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { Fragment, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { calculateDamage } from '../calcEngine'
import { buildAttackerInput, buildDefenderInput, buildField } from '../lib/battleState'
import useFieldState from '../hooks/useFieldState'
import { IS_DEBUG } from '../lib/debugBus'
import useCalcStore from '../store/useCalcStore'
import { buildSmogonString } from '../utils/smogonString'
import { calcEOT, findBestNHKO, findBestNHKOSitrus, contraccolpoDaMostrare, verdettoKO } from '../lib/damage'
import { formatPokeName } from '../utils/nomiPokemon'
import { MAX_HITS } from '../lib/rules'
import { colorePS } from '../lib/psSlot'
import { spriteUrl, fallbackSpriteUrl } from '../utils/sprite'
import { calcFinalStat } from '../utils/statCalc'
import pokemonData from '../data/pokemon.json'
import movesData from '../data/moves.json'
import { TYPE_NAMES, TYPE_COLORS } from '../data/typeChart'

// ── Helpers generici ──────────────────────────────────────────────────────────
//
// Qui stavano `calcHKO` e `formatHKO`. Rimosse nella sessione F-1.
//
// `calcHKO` stimava i colpi come `ceil(100 / dannoMinimo%)`, cioè assumendo
// che ogni colpo tirasse il roll più basso di tutti — e `formatHKO` etichettava
// quella stima «Garantito». Ma l'unico punto in cui il risultato veniva
// mostrato era il ramo finale del badge, quello raggiunto SOLO quando
// `findBestNHKO` ha già risposto `null`: cioè quando un KO, entro nove colpi,
// non esiste. Il pannello scriveva «Garantito 5HKO» dentro un riquadro
// intitolato «NESSUN KO».
//
// Non era un numero impreciso, era un numero falso per costruzione. Al suo
// posto c'è la frase che dice quello che il motore sa davvero:
// «nessun KO in N turni», con N = MAX_HITS.
//
// ── Sitrus Berry ──────────────────────────────────────────────────────────────

/**
 * Il riassunto testuale della Sitrus Berry.
 *
 * Il calcolo sta in `lib/damage.js` (`findBestNHKOSitrus`). Qui resta solo la
 * presentazione — quali etichette accostare al numero — che è l'unica parte
 * legata a i18n e ai componenti.
 *
 * Prima di F-1 questa funzione conteneva anche la DP con lo stato della bacca,
 * un tetto di 6 turni scritto a mano contro i 9 di `findBestNHKO`, e una
 * narrativa turno per turno che nessun componente renderizzava.
 */
function riassuntoSitrus(rolls, defHP, eotNet = 0, condParts = [], conSitrus = true, colpiPerTurno = 1, rollsFiglio = null) {
  const best = findBestNHKOSitrus(rolls, defHP, { eotNet, conSitrus, colpiPerTurno, rollsFiglio })
  // `condParts` sono le VOCI di `calcEOT` — {chiave, hp} — e non piu' tre
  // stringhe che il chiamante traduceva con una catena di ternari. La bacca si
  // aggiunge qui perche' non e' una voce di fine turno: si attiva sotto meta'
  // PS, e il suo recupero e' gia' dentro questa simulazione. `hp: 0` lo dice.
  const parti = conSitrus ? [...condParts, { chiave: 'sitrus', hp: 0 }] : [...condParts]

  if (!best) return { summary: { type: 'noKo', condParts: parti } }

  if (best.guaranteed) {
    return {
      summary: {
        type: 'guaranteed', turn: best.hits, condParts: parti,
        color: 'text-orange-400',
      },
    }
  }
  return {
    summary: {
      type: 'chance', pct: best.pct, turn: best.hits, condParts: parti,
      color: best.pct >= 50 ? 'text-orange-400' : 'text-yellow-400',
    },
  }
}

// ── Type badge ────────────────────────────────────────────────────────────────

function TypeBadge({ typeIdx }) {
  const { t } = useTranslation()
  const name = TYPE_NAMES[typeIdx] || ''
  const cls  = TYPE_COLORS[name] || 'bg-gray-600 text-white'
  const displayName = t(`types.${name}`, { defaultValue: name })
  return <span className={`inline-block rounded-md px-2 text-[12px]/[1.4] font-semibold ${cls}`}>{displayName.toUpperCase()}</span>
}

/** Il colore dei bordi (cerchio, card mossa) è lo stesso del badge, non un secondo elenco. */
const coloreTipo = (name) => `var(--color-${TYPE_COLORS[name]?.match(/^bg-(\S+)/)[1] ?? 'gray-600'})`

// ── Le voci di fine turno ─────────────────────────────────────────────────────
//
// `calcEOT` torna una LISTA di voci — sabbia, Avanzi, e da oggi le cinque
// abilita' che muovono i PS — con il segno gia' dentro. Qui si decide soltanto
// come si chiamano.
//
// Prima erano tre elenchi scritti a mano: la barra narrativa (tolta in PP), la
// catena dei PS e `smogonString`. Ognuno sapeva di due voci, e con sette sarebbero stati tre
// elenchi liberi di divergere.

/**
 * Le voci che non sono né meteo né strumento né abilità: i tre stati che a
 * fine turno tolgono PS. Nome breve e nome esteso.
 *
 * Stanno in una tabella e non in una catena di ternari perché sono tre e
 * domani potrebbero essere quattro — e perché i nomi degli stati (`statuses.*`)
 * sono aggettivi, «Bruciato», che accanto a «−11 HP» leggono male: qui servono
 * i sostantivi.
 */
const VOCI_DI_STATO = {
  'burned':         { breve: 'report.burn',   esteso: 'eot.burn_damage' },
  'poisoned':       { breve: 'report.poison', esteso: 'eot.poison_damage' },
  'badly-poisoned': { breve: 'report.toxic',  esteso: 'eot.toxic_damage' },
}

/** Il nome breve, quello sotto l'icona nella catena dei PS. */
function nomeVoce(voce, t) {
  if (voce.chiave === 'sand')      return t('report.sandstorm')
  if (voce.chiave === 'leftovers') return t('report.leftovers')
  if (VOCI_DI_STATO[voce.chiave])  return t(VOCI_DI_STATO[voce.chiave].breve)
  // `abilities.*` e' la fonte unica dei nomi: scriverne una copia in `report.*`
  // e' esattamente il difetto che `traduzioni.test.js` esiste per impedire.
  return t(`abilities.${voce.chiave}`, { defaultValue: voce.chiave })
}

/** Il nome esteso, quello della riga «dopo …»: dice anche se cura o toglie. */
function etichettaVoce(voce, t) {
  if (voce.chiave === 'sand')      return t('eot.sandstorm_damage')
  if (voce.chiave === 'leftovers') return t('eot.leftovers_recovery')
  if (VOCI_DI_STATO[voce.chiave])  return t(VOCI_DI_STATO[voce.chiave].esteso)
  const nome = t(`abilities.${voce.chiave}`, { defaultValue: voce.chiave })
  return voce.hp >= 0
    ? t('eot.recovery_from', { nome })
    : t('eot.damage_from', { nome })
}

// ── CopyCalcButton ────────────────────────────────────────────────────────────

function CopyCalcButton({ smogon }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => navigator.clipboard.writeText(smogon).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) })}
      aria-label={t("report.copy_calc_aria")}
      className={`${MINI} ${copied ? 'border-brace/50 text-brace' : ''}`}
    >
      {copied ? 'Copied' : t('report.copy_calc')}
    </button>
  )
}

// ── Il verdetto del pannello ──────────────────────────────────────────────────

/**
 * I punti salute, il fine turno e il verdetto di una mossa: li legge il
 * riquadro KO del dettaglio e, su telefono, la fascia in basso. Spostati qui
 * da MoveCard (S4, Task 6) senza cambiarne una riga di calcolo, perché la
 * fascia dicesse lo stesso verdetto del riquadro e non una seconda copia.
 */
function esitoKO(result, def, field, t) {
  const rolls  = result.rolls
  const colpi  = result.colpi ?? 1
  const rollsFiglio = result.rollsFiglio ?? null
  // ══ DUE NUMERI, DUE SIGNIFICATI ═══════════════════════════════════════════
  //
  // `defHP`      il MASSIMO. E' il denominatore delle percentuali, e il tetto
  //              di ogni cura: la Baccarancia ne ridà un quarto, e nessuno
  //              guarisce sopra il proprio massimo.
  // `psIniziali` quelli CORRENTI, cioè da dove parte questo turno. Sono la
  //              soglia del KO, e quanti colpi servono.
  //
  // Erano uno solo: sullo stesso attacco la cella diceva «KO? 13%» e il
  // pannello «2HKO 2,3%», con la barra che partiva da 221. La percentuale
  // del danno resta sul MASSIMO, il KO guarda il RESIDUO.
  const defHP = result.defHP
  const psIniziali = result.defPS ?? defHP
  const defTypes = pokemonData[def.key]?.type || []
  // `eot` è il delta del turno UNO (la catena disegna un turno); `eotAlTurno` la
  // successione: chi conta i turni al KO deve sapere che al terzo l'iride toglie 34 e non 11.
  const { voci, eotNet: eot, eotAlTurno } = calcEOT(def, defHP, field.weather, defTypes)

  const endOfTurnInfo = (() => {
    if (result.minPct >= 100) return null

    const best = findBestNHKO(rolls, psIniziali, eotAlTurno, { colpiPerTurno: colpi, rollsFiglio })
    if (!best || best.hits === 1) return null

    // ─── L'ETICHETTA LA COMPONE IL BADGE, NON QUESTA FUNZIONE ─────────────
    // Viaggia il NUMERO, e la frase la sceglie chi la scrive, da una stringa
    // tradotta per lingua: l'italiano vuole «2HKO Possibile» e «Garantito 2HKO».
    const label = `${best.hits}HKO`

    if (voci.length === 0) {
      // Nessun EOT — solo badge, nessun breadcrumb
      return best.guaranteed
        ? { hits: best.hits, hkoSuffix: label, guaranteed: true }
        : { hits: best.hits, hkoSuffix: label, pct: best.pct }
    }

    const condStr = voci.map(v => etichettaVoce(v, t)).join(` ${t('eot.and')} `)

    if (eot === 0) return { text: `${condStr} ${t('eot.neutralize')}`, hkoSuffix: null }

    if (best.guaranteed) {
      return { text: `${t('eot.guaranteed')} ${label} ${t('eot.after')} ${condStr}`, hits: best.hits, hkoSuffix: label, guaranteed: true, coda: condStr }
    }
    return { text: `${best.pct}% ${t('eot.chance_to')} ${label} ${t('eot.after')} ${condStr}`, hits: best.hits, hkoSuffix: label, pct: best.pct, coda: condStr }
  })()

  // ─── «UCCIDE?» SI CHIEDE AI PUNTI SALUTE, NON ALLA PERCENTUALE ───────────
  // Erano `minPct >= 100` e `maxPct >= 100`, il 100% del MASSIMO: su un
  // bersaglio a metà vita il riquadro del verdetto restava vuoto.
  const isOHKO = result.minDmg >= psIniziali
  const hasOHKOChance = !isOHKO && result.maxDmg >= psIniziali
  // % chance OHKO reale
  const ohkoPct = Math.round(rolls.filter(r => r >= psIniziali).length / rolls.length * 1000) / 10

  return { defHP, psIniziali, voci, eotAlTurno, endOfTurnInfo, isOHKO, hasOHKOChance, ohkoPct }
}

/** Numero, frase e colore del riquadro KO. Una frase sola per i quattro casi
 *  (vedi `pannelloPuntiSalute.test.jsx`): «Garantito 1HKO», «2HKO Possibile»… */
function riquadroKO({ isOHKO, hasOHKOChance, ohkoPct, endOfTurnInfo }, t) {
  if (isOHKO) return { valore: '100%', testo: t('eot.hko_garantito', { n: 1 }), cls: 'text-red-400' }
  if (hasOHKOChance) return { valore: `${ohkoPct}%`, testo: t('eot.hko_possibile', { n: 1 }), cls: 'text-orange-400' }
  if (endOfTurnInfo) {
    // La coda «dopo la sabbia» è il contesto, non il verdetto: si aggiunge dopo.
    const frase = endOfTurnInfo.hits
      ? t(endOfTurnInfo.guaranteed ? 'eot.hko_garantito' : 'eot.hko_possibile', { n: endOfTurnInfo.hits })
      : endOfTurnInfo.text
    const coda = endOfTurnInfo.hits && endOfTurnInfo.coda ? ` ${t('eot.after')} ${endOfTurnInfo.coda}` : ''
    return { valore: endOfTurnInfo.pct ? `${endOfTurnInfo.pct}%` : '100%', testo: frase + coda, frase, cls: 'text-yellow-300' }
  }
  return { valore: '—', testo: t('report.no_ko_in_n', { turni: MAX_HITS }), cls: 'text-gray-400' }
}

// ── Pezzi del dettaglio (mockup A-v2) ─────────────────────────────────────────

/** Titolo, «Copia» e, nel pannello laterale, «Chiudi»: una riga sola (prima
 *  il pannello laterale aveva un suo titolo sopra quello del report). */
function Intestazione({ titolo, smogon, onClose }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-sm/[1.4] font-medium text-gray-100">{titolo}</h2>
      <div className="flex items-center gap-1">
        {smogon && <CopyCalcButton smogon={smogon} />}
        {onClose && (
          <button type="button" onClick={onClose} aria-label={t('report.close_aria')} className={MINI}>
            {t('ui.close')}
          </button>
        )}
      </div>
    </div>
  )
}

/** Il Pokémon: cerchio da 56 px col bordo del primo tipo, nome, tipi. */
function Scheda({ pkey, etichetta, children }) {
  const tipi = pokemonData[pkey]?.type || []
  return (
    <div className="min-w-0 text-center">
      {etichetta && <div className="text-[12px] text-gray-400">{etichetta}</div>}
      <div className="mx-auto mb-1.5 flex size-14 items-center justify-center overflow-hidden rounded-full border-2 bg-gray-800"
        style={{ borderColor: coloreTipo(TYPE_NAMES[tipi[0]]) }}>
        <img src={spriteUrl(pkey)} alt={pkey} className="size-12 object-contain"
          onError={e => { const fb = fallbackSpriteUrl(pkey); if (fb && e.target.src !== fb) e.target.src = fb; else e.target.style.display = 'none' }} />
      </div>
      <div className="text-gray-100 capitalize break-words">{pkey.replace(/-/g, ' ')}</div>
      {/* In linea con uno spazio, non in flex: è la spaziatura del mockup. */}
      <div>{tipi.map((ti, i) => <Fragment key={ti}>{i > 0 && ' '}<TypeBadge typeIdx={ti} /></Fragment>)}</div>
      {children}
    </div>
  )
}

/** Una riga di «turno per turno»: etichetta a sinistra, valore a destra, linea sopra. */
function Riga({ etichetta, valore, cls = '', children }) {
  return (
    <div className="border-t border-line py-2 text-gray-300">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 first-letter:uppercase">{etichetta}</span>
        <span className={`shrink-0 whitespace-nowrap ${cls}`}>{valore}</span>
      </div>
      {children}
    </div>
  )
}

/** I 16 valori (o le 16 somme) in griglia 8×2. Con `ko` (solo il cumulativo) anche
 *  barra a segmenti e min · soglia KO · max. */
function Valori({ valori, soglia, ko, min, max }) {
  const { t } = useTranslation()
  return (
    <>
      <div className="grid grid-cols-8 gap-1">
        {valori.map((r, i) => (
          <span key={i}
            className={`rounded-md py-1 text-center text-[12px]/[1.4] ${r >= soglia ? 'bg-red-400/10 text-red-400' : 'bg-gray-800 text-gray-300'}`}>
            {r}
          </span>
        ))}
      </div>
      {ko && <>
      <div className="mt-2 flex gap-0.5">
        {ko.map((isKO, i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-sm ${isKO ? 'bg-red-400' : 'bg-gray-600'}`} />
        ))}
      </div>
      <div className="mt-2 flex justify-between gap-2 text-xs text-gray-400">
        <span>{t('report.min')} {min}</span>
        <span className="text-center">{t('report.ko_threshold')}: ≥ {soglia} HP</span>
        <span>{t('report.max')} {max}</span>
      </div>
      </>}
    </>
  )
}

// Bottoni piccoli del dettaglio (Copia, Chiudi): 28 px, 44 sul telefono.
const MINI = 'inline-flex min-h-7 items-center justify-center gap-2 rounded-lg border border-line px-3 text-[12px] text-gray-300 transition-colors hover:border-line2 hover:text-gray-100 max-[721px]:min-h-11'

/** Una mossa dell'attaccante: nome, percentuale, tipo. La usano il singolo e il cumulativo. */
function MossaCard({ move, result, attiva, onClick }) {
  const { t } = useTranslation()
  const mData = movesData[move]
  const tipo = result.effectiveMoveType ?? ((move === 'weather ball' && result.weatherBallType != null) ? result.weatherBallType : mData?.type)
  const nomeTipo = TYPE_NAMES[tipo] || 'Normal'
  const isStatus = mData?.category === 2
  // Come nella matrice: rosso il KO certo, arancio da metà vita in su.
  const colore = isStatus ? 'text-gray-400'
    : verdettoKO(result).stato === 'certo' ? 'text-red-400'
    : result.maxPct >= 50 ? 'text-orange-400' : 'text-gray-100'
  return (
    <button type="button" onClick={onClick} style={{ borderLeftColor: coloreTipo(nomeTipo) }}
      className={`grid min-h-11 content-start rounded-lg border border-l-[3px] px-3 py-2 text-left transition-colors ${attiva ? 'border-line2 bg-gray-800' : 'border-line hover:bg-gray-800/60'}`}>
      {/* Solo l'iniziale: `capitalize` faceva «Omaggio Ai KO» del nome tradotto. */}
      <span className="text-gray-100 first-letter:uppercase break-words">{t(`moves.${move}`, { defaultValue: move.replace(/-/g, ' ') })}</span>
      <span className="flex flex-wrap items-center justify-between gap-x-1">
        <b className={colore}>{isStatus ? '—' : `${result.minPct}–${result.maxPct}%`}</b>
        {/* Tipo con i colori pieni dei badge dell'app: il colore su colore al 20% era sotto 4,5:1 (Spettro 2,2). */}
        <TypeBadge typeIdx={TYPE_NAMES.indexOf(nomeTipo)} />
      </span>
    </button>
  )
}

// ── MoveCard NCP style ────────────────────────────────────────────────────────

// Esportata per `pannelloFineTurno.test.jsx`, che la monta da sola con un
// `field` scritto a mano. Il pannello intero non e' montabile in un test: il
// meteo lo legge dallo store, e in SSR Zustand serve lo stato INIZIALE, non
// quello impostato dal test. Qui il campo arriva come proprieta', e la catena
// del fine turno si vede davvero disegnata.
export function MoveCard({ atk, def, move, result, field = {}, computedMoves, activeMoveKey, onMoveSelect, onClose }) {
  const { t } = useTranslation()

  // ── Pannello di debug: la cella cliccata, non l'ultima calcolata ──────────
  // Il motore pubblica il log solo se glielo si chiede con `debug: true`, e la
  // tabella non glielo chiede mai. Finora il pannello mostrava quindi
  // l'ultimo dei ~576 calcoli del render, cioè uno a caso.
  //
  // Qui rifacciamo il calcolo della mossa che l'utente sta guardando, con il
  // debug acceso, così il log pubblicato è il suo. Costa una chiamata in più
  // (~1 µs dopo la sessione A) e solo con ?debug=yes nell'URL: a debug spento
  // l'effetto esce subito. Rigirando a ogni cambio di mossa, il pannello segue
  // anche i tab dentro il ReportPanel.
  useEffect(() => {
    if (!IS_DEBUG) return
    calculateDamage({
      attacker: buildAttackerInput(atk),
      defender: buildDefenderInput(def),
      move,
      field,
      debug: true,
    })
  }, [atk, def, move, field])

  const smogon = buildSmogonString(atk, def, move, result, field)
  // I roll sono di UN colpo (vedi il contratto in cima a `calculateDamage`).
  // `colpi` dice quante volte, e va passato a chi calcola la probabilità di
  // KO: dieci colpi da 10-13 non sono un colpo da 100-130.
  // `?? 1` perché un risultato di immunità esce da un `return` anticipato e
  // non porta il campo: lì il danno è zero e il numero di colpi non conta.
  const rolls  = result.rolls
  const colpi  = result.colpi ?? 1
  // Parental Bond: i due colpi hanno numeri diversi, quindi non basta contarli.
  const rollsFiglio = result.rollsFiglio ?? null
  // `defHP` (il massimo) e `psIniziali` (i correnti), il fine turno e il verdetto:
  // tutto in `esitoKO`, che la fascia su telefono legge uguale.
  const esito = esitoKO(result, def, field, t)
  const { defHP, psIniziali, voci, eotAlTurno, isOHKO, hasOHKOChance } = esito
  // La Baccarancia conta solo se il Pokémon al colpo peggiore sopravvive, e
  // «sopravvive» si misura sui punti salute che ha, non sul massimo.
  const hasSitrus = def.item === 'sitrus berry' && result.minDmg < psIniziali
  const sitrus = hasSitrus ? riassuntoSitrus(rolls, psIniziali, eotAlTurno, voci, true, colpi, rollsFiglio) : null

  const formatSummary = (s) => {
    if (!s) return ''
    const partLabels = (s.condParts || []).map(v =>
      v.chiave === 'sitrus' ? t('eot.sitrus_recovery') : etichettaVoce(v, t)
    )
    const condStr = partLabels.join(` ${t('eot.and')} `)
    if (s.type === 'noKo')       return `${t('eot.no_ko_in_n', { turni: MAX_HITS })} ${condStr}`
    if (s.type === 'guaranteed') return `${t('eot.guaranteed')} ${s.turn}HKO ${t('eot.after')} ${condStr}`
    if (s.type === 'chance')     return `${s.pct}% ${t('eot.chance_to')} ${s.turn}HKO ${t('eot.after')} ${condStr}`
    return condStr
  }

  // Rock Head lo azzera sulle dieci di tipo `damage`. La decisione sta in
  // `contraccolpoDaMostrare`, non qui, perche' cosi' e' provabile senza
  // montare il componente.
  const moveRecoil = contraccolpoDaMostrare(movesData[move]?.recoil, atk.ability)
    ? movesData[move].recoil
    : null
  let recoilInfo = null
  if (moveRecoil) {
    const atkPokeData = pokemonData[atk.key]
    const atkHPBase = atkPokeData?.stats?.[0] ?? 0
    const atkHP = calcFinalStat(atkHPBase, atk.sps?.[0] ?? 0, 50, null, 0)
    const [rNum, rDen] = moveRecoil.fraction
    if (moveRecoil.type === 'damage') {
      // Il contraccolpo è una frazione del danno INFLITTO, e non si può
      // infliggere più dei punti salute che il bersaglio ha addosso: il taglio
      // è sui residui, non sul massimo.
      const minRoll = Math.min(rolls[0], psIniziali)
      const maxRoll = Math.min(rolls[rolls.length - 1], psIniziali)
      const minRecoilHP = Math.floor(minRoll * rNum / rDen)
      const maxRecoilHP = Math.floor(maxRoll * rNum / rDen)
      const minPct = Math.round(minRecoilHP * 1000 / atkHP) / 10
      const maxPct = Math.round(maxRecoilHP * 1000 / atkHP) / 10
      recoilInfo = t('report.recoil', { valore: `${minPct} - ${maxPct}` })
    } else {
      recoilInfo = t('report.recoil', { valore: Math.floor(rNum / rDen * 1000) / 10 })
    }
  }

  const isSpread = movesData[move]?.spread === true
  const nomeMossa = t(`moves.${move}`, { defaultValue: move.replace(/-/g, ' ') })
  const riquadro = riquadroKO(esito, t)

  // ─── La catena dei punti salute, a righe (S4, Task 6) ─────────────────────
  // Era una fila di emoji (❤️ ⚔️ 🎯) con i numeri sotto; il mockup A-v2 la
  // scrive come righe «etichetta · valore». I passi e i numeri sono gli stessi.
  // La Baccarancia ridà un quarto del MASSIMO, non del residuo, e il tetto di
  // ogni cura resta il massimo; la catena parte da dove il Pokémon è adesso.
  const sitrusHeal = Math.floor(defHP * 0.25)
  let hpMin = Math.max(0, psIniziali - result.maxDmg)
  let hpMax = Math.max(0, psIniziali - result.minDmg)
  const hpAfterMove = [hpMin, hpMax]
  if (sitrus) { hpMin = Math.min(hpMin + sitrusHeal, defHP); hpMax = Math.min(hpMax + sitrusHeal, defHP) }
  const hpAfterSitrus = [hpMin, hpMax]
  // Un passo per voce, nell'ordine di `calcEOT`; `reduce` perché la catena è un accumulo.
  const passi = voci.reduce((acc, voce) => {
    const [min, max] = acc.length ? acc[acc.length - 1].range : [hpMin, hpMax]
    acc.push({
      voce,
      range: [
        Math.max(0, Math.min(min + voce.hp, defHP)),
        Math.max(0, Math.min(max + voce.hp, defHP)),
      ],
    })
    return acc
  }, [])
  const finalRange = passi.length > 0 ? passi[passi.length - 1].range : sitrus ? hpAfterSitrus : hpAfterMove
  // Quanto ha perso IN QUESTO TURNO (da dove partiva), in percentuale del massimo.
  const minFinalPct = Math.round(Math.max(0, psIniziali - finalRange[1]) / defHP * 1000) / 10
  const maxFinalPct = Math.round(Math.max(0, psIniziali - finalRange[0]) / defHP * 1000) / 10
  const intervallo = (r) => r[0] === r[1] ? `${r[0]}` : `${r[0]}–${r[1]}`
  const ferito = psIniziali < defHP
  const nomeDif = formatPokeName(def.key)
  const rigaPS = (range, k) => <Riga key={k} etichetta={t('report.hp_left')} valore={intervallo(range)} />

  return (
    <div className="grid grid-cols-1 gap-4 text-sm/[1.4]">
      <Intestazione titolo={t('report.selected_matchup')} smogon={smogon} onClose={onClose} />

      {/* Attaccante → difensore, affiancati a ogni larghezza (mockup). */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3">
        <Scheda pkey={atk.key} />
        <span aria-hidden="true" className="self-center text-[12px] text-gray-400">→</span>
        <Scheda pkey={def.key} />
      </div>

      {/* Mossa, numero grande (mai a capo) e riquadro del verdetto */}
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div>
            <span className="text-[12px] text-gray-400"><span className="sr-only">{t('report.selected_move')}: </span>{nomeMossa}</span>
            {recoilInfo && <span className="ml-2 text-[12px] text-orange-400">({recoilInfo})</span>}
            {isSpread && <span className="ml-2 rounded border border-line2 px-1.5 text-[12px] text-gray-300">Spread</span>}
          </div>
          {/* 28 px come nel mockup; nei pannelli stretti scende, o finisce sopra il riquadro KO. */}
          <div className="whitespace-nowrap text-[length:clamp(20px,7.4cqw,28px)]/[1.2] font-medium text-gray-100">{result.minPct} – {result.maxPct}%</div>
          <div><span className="text-[12px] text-gray-400">{result.minDmg} – {result.maxDmg} HP</span></div>
        </div>
        <div className="shrink-0 flex flex-col items-end">
          <div className="w-28 rounded-lg border border-line2 p-2 text-center">
            <div className={`text-xl/[1.4] font-medium ${riquadro.cls}`}>{riquadro.valore}</div>
            <div><span className="text-[12px] text-gray-400">{riquadro.testo}</span></div>
          </div>
        </div>
      </div>

      {/* Le mosse in griglia 2×2 */}
      {computedMoves && computedMoves.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {computedMoves.map(({ move: mv, result: res }) => (
            <MossaCard key={mv} move={mv} result={res} attiva={mv === activeMoveKey} onClick={() => onMoveSelect(mv)} />
          ))}
        </div>
      )}

      {/* Turno per turno */}
      <div id="damage-breakdown-card">
        <h3 className="mb-1 text-sm/[1.4] font-medium text-gray-100">{t('report.turn_breakdown')}</h3>
        <div>
          <Riga etichetta={`${t('report.start')} · ${nomeDif}`} valore={`${ferito ? `${psIniziali} / ${defHP}` : defHP} HP`}>
            {/* Da quanti punti salute parte il turno: «111 HP» da solo non dice che
                manca qualcosa. Scelta di Simone fra tre: la barra mostra il VUOTO,
                col colore della barra dell'editor (`colorePS`). A vita piena non c'è. */}
            {ferito && (
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-800"
                   title={`${psIniziali} / ${defHP} — ${Math.round(psIniziali / defHP * 100)}%`}>
                <div className="h-full rounded-full"
                     style={{ width: `${(psIniziali / defHP) * 100}%`, backgroundColor: colorePS(psIniziali, defHP) }} />
              </div>
            )}
          </Riga>
          <Riga etichetta={t('report.damage')} valore={`${result.minDmg}–${result.maxDmg}`} />
          {rigaPS(hpAfterMove, 'dopo-mossa')}
          {!isOHKO && <>
            {sitrus && <>
              <Riga etichetta={t('report.sitrus_berry')} valore={`+${sitrusHeal} HP`} cls="text-green-400" />
              {rigaPS(hpAfterSitrus, 'dopo-sitrus')}
            </>}
            {passi.map(({ voce, range }) => (
              <Fragment key={`passo-${voce.chiave}`}>
                <Riga etichetta={nomeVoce(voce, t)} valore={`${voce.hp >= 0 ? '+' : '−'}${Math.abs(voce.hp)} HP`}
                  cls={voce.hp >= 0 ? 'text-green-400' : 'text-red-400'} />
                {rigaPS(range, `dopo-${voce.chiave}`)}
              </Fragment>
            ))}
          </>}
          <Riga etichetta={t('report.result')}
            valore={isOHKO || hasOHKOChance ? `${riquadro.valore} · ${riquadro.testo}` : `${minFinalPct}–${maxFinalPct}%`}
            cls={isOHKO || hasOHKOChance ? riquadro.cls : ''}>
            {/* Il verdetto che conta la Baccarancia: lo diceva solo la riga a frecce, tolta. */}
            {sitrus && !hasOHKOChance && <div className="text-right text-[12px] text-orange-400">{formatSummary(sitrus.summary)}</div>}
          </Riga>
        </div>
      </div>

      <div id="damage-rolls-card">
        <h3 className="mb-2 text-sm/[1.4] font-medium text-gray-100">{t('report.damage_rolls')}</h3>
        <Valori valori={rolls} soglia={psIniziali} />
      </div>
    </div>
  )
}

// ── SinglePanel ───────────────────────────────────────────────────────────────

// Le mosse che fanno danno, col campo attuale, e la migliore. La usano SinglePanel e la fascia.
function useMosseCalcolate({ atk, def, dir }) {
  const campo = useFieldState()

  // Un solo campo, costruito una volta e usato sia dal calcolo che da MoveCard.
  // Prima erano due oggetti identici scritti a mano, uno dentro il useMemo e
  // uno fuori: due copie della stessa cosa che potevano divergere.
  const field = useMemo(() => buildField(campo, dir), [campo, dir])

  const computedMoves = useMemo(() => {
    const attacker = buildAttackerInput(atk)
    const defender = buildDefenderInput(def)
    return (atk.moves || []).filter(Boolean)
      .map(move => ({ move, result: calculateDamage({ attacker, defender, move, field }) }))
      .filter(({ result }) => result && !result.immune && result.maxPct > 0)
  }, [atk, def, field])

  const defaultMove = computedMoves.length > 0 ? computedMoves.reduce((a, b) => b.result.maxPct > a.result.maxPct ? b : a) : null
  return { field, computedMoves, defaultMove }
}

function SinglePanel({ entry, onClose }) {
  const { t } = useTranslation()
  const { atk, def } = entry
  const { field, computedMoves, defaultMove } = useMosseCalcolate(entry)

  const [selectedMove, setSelectedMove] = useState(null)
  const activeMoveKey = selectedMove || defaultMove?.move
  const active = computedMoves.find(m => m.move === activeMoveKey) || defaultMove

  // Anche senza mosse il titolo e «Chiudi» restano: nel pannello laterale sono l'unica uscita col mouse.
  if (computedMoves.length === 0) return (
    <div className="grid grid-cols-1 gap-4">
      <Intestazione titolo={t('report.selected_matchup')} onClose={onClose} />
      <div className="text-gray-400 text-xs">{t("ui.no_offensive_moves")}</div>
    </div>
  )

  return active ? (
    <MoveCard
      atk={atk}
      def={def}
      move={active.move}
      result={active.result}
      field={field}
      computedMoves={computedMoves}
      activeMoveKey={activeMoveKey}
      onMoveSelect={setSelectedMove}
      onClose={onClose}
    />
  ) : null
}

// ── CumulativePanel ───────────────────────────────────────────────────────────

export function CumulativePanel({ entries, onClose }) {
  const { t } = useTranslation()
  const [entry1, entry2] = entries
  const def = entry1.def
  const campo = useFieldState()

  const buildMoves = (atk, dir) => {
    const attacker = buildAttackerInput(atk)
    const defender = buildDefenderInput(def)
    const field    = buildField(campo, dir)
    return (atk.moves || []).filter(Boolean)
      .map(move => ({ move, result: calculateDamage({ attacker, defender, move, field }) }))
      .filter(({ result }) => result && !result.immune && result.maxPct > 0)
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const moves1 = useMemo(() => buildMoves(entry1.atk, entry1.dir), [entry1.atk, entry1.dir, def, campo])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const moves2 = useMemo(() => buildMoves(entry2.atk, entry2.dir), [entry2.atk, entry2.dir, def, campo])

  const [sel1, setSel1] = useState(null)
  const [sel2, setSel2] = useState(null)
  const default1 = moves1.length > 0 ? moves1.reduce((a, b) => b.result.maxPct > a.result.maxPct ? b : a) : null
  const default2 = moves2.length > 0 ? moves2.reduce((a, b) => b.result.maxPct > a.result.maxPct ? b : a) : null
  const active1  = moves1.find(m => m.move === (sel1 || default1?.move)) || default1
  const active2  = moves2.find(m => m.move === (sel2 || default2?.move)) || default2

  const cumulative = useMemo(() => {
    if (!active1 || !active2) return null
    const r1 = active1.result, r2 = active2.result
    // La stessa divisione del pannello singolo: il massimo è il denominatore,
    // i residui sono la soglia. Qui la domanda è «i due insieme lo ammazzano?»,
    // e la risposta dipende da quanti punti salute ha ADESSO.
    const defHP = r1.defHP
    const psIniziali = r1.defPS ?? defHP
    const rolls1 = r1.rolls, rolls2 = r2.rolls
    let koCount = 0
    for (const a of rolls1) for (const b of rolls2) if (a + b >= psIniziali) koCount++
    const totalCombos = rolls1.length * rolls2.length
    const minSum = rolls1[0] + rolls2[0]
    const maxSum = rolls1[rolls1.length - 1] + rolls2[rolls2.length - 1]
    const minPct = Math.floor(minSum / defHP * 1000) / 10
    const maxPct = Math.floor(maxSum / defHP * 1000) / 10
    const koOf16 = Math.round(koCount / (totalCombos / 16))
    return { minPct, maxPct, defHP, psIniziali, minSum, maxSum, koCount, totalCombos, koOf16, rolls1, rolls2 }
  }, [active1, active2])

  // Il KO garantito è «anche il tiro peggiore basta», e basta CONTRO I PUNTI
  // SALUTE CHE HA, non contro il 100% del massimo. Colori del mockup: rosso il
  // KO certo, ambra il probabile, terziario il «niente KO».
  const badge = !cumulative ? null :
    cumulative.minSum >= cumulative.psIniziali ? { text: '✓ ' + t('eot.guaranteed') + ' KO', cls: 'text-red-400' } :
    cumulative.koOf16 > 0    ? { text: `⚡ ${t('report.likely_ko')} (${cumulative.koOf16}/16)`, cls: 'text-amber-400' } :
                               { text: '✗ ' + t('report.no_ko'), cls: 'text-gray-400' }

  // Gli stessi due numeri del pannello singolo, presi dal risultato del motore.
  const psMax = cumulative?.defHP ?? 0
  const psOra = cumulative?.psIniziali ?? psMax

  return (
    <div className="grid grid-cols-1 gap-4 text-sm/[1.4]">
      <Intestazione titolo={t('report.selected_matchup')} onClose={onClose} />

      {/* Il difensore: i suoi punti salute stanno sulla SUA scheda (scelta di
          Simone), solo se non sono pieni. */}
      <Scheda pkey={def.key} etichetta={t('report.defender')}>
        {psMax > 0 && psOra < psMax && (
          <div className="mx-auto mt-1.5 w-28">
            <div className="text-[12px] font-medium text-gray-100 whitespace-nowrap">
              {psOra} / {psMax} HP
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-gray-800 overflow-hidden"
                 title={`${Math.round(psOra / psMax * 100)}%`}>
              <div className="h-full rounded-full"
                   style={{ width: `${(psOra / psMax) * 100}%`, backgroundColor: colorePS(psOra, psMax) }} />
            </div>
          </div>
        )}
      </Scheda>

      {/* Il danno combinato (riquadro del mockup). Il denominatore è il massimo. */}
      {cumulative && (
        <div data-danno-cumulativo className="grid gap-1 rounded-lg border border-line2 p-3 text-center">
          <div className="text-[12px] text-gray-400">{t("report.combined_damage")}</div>
          <div className="whitespace-nowrap text-[28px]/[1.2] font-medium text-gray-100">{cumulative.minPct} – {cumulative.maxPct}%</div>
          <div className="text-[12px] text-gray-400">
            {cumulative.minSum} – {cumulative.maxSum} HP / {cumulative.defHP} HP
          </div>
          <div className={`mt-1 text-sm font-semibold ${badge.cls}`}>{badge.text}</div>
        </div>
      )}

      {/* Le mosse di ciascun attaccante, numerate come ① ② nella matrice */}
      {[entry1, entry2].map((entry, idx) => {
        const moves = idx === 0 ? moves1 : moves2
        const sel = idx === 0 ? sel1 : sel2
        const setSel = idx === 0 ? setSel1 : setSel2
        const deflt = idx === 0 ? default1 : default2
        const atkTypes = pokemonData[entry.atk.key]?.type || []
        return (
          <div key={idx} className="grid gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-gray-300">
              <span aria-hidden="true" className="inline-grid size-4 place-items-center rounded-full bg-gray-100 text-xs font-semibold text-gray-900">{idx + 1}</span>
              <img src={spriteUrl(entry.atk.key)} alt="" className="size-8 object-contain"
                onError={e => { const fb = fallbackSpriteUrl(entry.atk.key); if (fb && e.target.src !== fb) e.target.src = fb; else e.target.style.display = 'none' }} />
              <span>{t('report.attacker_n', { n: idx + 1 })} · <span className="font-medium text-gray-100 capitalize">{entry.atk.key.replace(/-/g, ' ')}</span></span>
              <span className="flex gap-1">{atkTypes.map(ti => <TypeBadge key={ti} typeIdx={ti} />)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {moves.map(({ move: mv, result: res }) => (
                <MossaCard key={mv} move={mv} result={res} attiva={mv === (sel || deflt?.move)} onClick={() => setSel(mv)} />
              ))}
            </div>
          </div>
        )
      })}

      {/* Le 16 somme: 16 passi uniformi da minSum a maxSum; i segmenti KO sono
          quelli in fondo, quanti ne dice `koOf16`. */}
      {cumulative && (() => {
        const { minSum, maxSum, psIniziali, koOf16 } = cumulative
        const step = (maxSum - minSum) / 15
        const sums = Array.from({ length: 16 }, (_, i) => Math.round(minSum + i * step))
        const segColors = Array.from({ length: 16 }, (_, i) => i >= 16 - koOf16)
        return (
          <div>
            <h3 className="mb-2 text-sm/[1.4] font-medium text-gray-100">{t('report.combined_damage')}</h3>
            <Valori valori={sums} soglia={psIniziali} ko={segColors} min={minSum} max={maxSum} />
          </div>
        )
      })()}

      {/* Stringhe Smogon */}
      <div className="space-y-2 border-t border-line pt-3">
        {[entry1, entry2].map((entry, idx) => {
          const activeSel = idx === 0 ? active1 : active2
          if (!activeSel) return null
          return (
            <div key={idx} className="text-xs font-mono text-gray-400 leading-relaxed">
              {buildSmogonString(entry.atk, def, activeSel.move, activeSel.result)}
            </div>
          )
        })}
      </div>
    </div>
  )
}


// ── ReportPanel root ──────────────────────────────────────────────────────────

// Le voci con gli slot attuali dello store: quelle della selezione sono la fotografia del clic.
function useVociVive(selection) {
  const team1 = useCalcStore(s => s.team1)
  const team2 = useCalcStore(s => s.team2)
  const getSlot = (teamKey, index) => (teamKey === 'team1' ? team1 : team2)[index]
  return (selection || []).map(entry => ({ ...entry, atk: getSlot(entry.atkTeam, entry.atkIndex) || entry.atk, def: getSlot(entry.defTeam, entry.defIndex) || entry.def }))
}

// Il contenuto del dettaglio, senza card: la card (o il pannello, o la vista
// piena) la mette l'ospite, PannelloDettaglio. `onClose` solo dal pannello laterale.
export default function ReportPanel({ selection, onClose }) {
  const { t } = useTranslation()
  const isDouble = Array.isArray(selection) && selection.length === 2
  const vive = useVociVive(selection)
  if (!selection || selection.length === 0) return null
  const entry1 = vive[0]
  const liveSelection = isDouble ? vive.slice(0, 2) : [entry1]

  return (
    <section aria-label={t("report.damage_report_aria")}>
      {isDouble
        ? <CumulativePanel entries={liveSelection} onClose={onClose} />
        : <SinglePanel entry={entry1} onClose={onClose} />
      }
    </section>
  )
}


// ── FasciaDettaglio ───────────────────────────────────────────────────────────

/** Su telefono: il riassunto fisso in basso; toccarlo apre il dettaglio a schermo intero. */
export function FasciaDettaglio({ selection, onApri, rif }) {
  const { t } = useTranslation()
  const [voce, seconda] = useVociVive(selection)
  const { field, defaultMove } = useMosseCalcolate(voce)
  const ko = defaultMove && verdettoKO(defaultMove.result)
  // Senza KO in un colpo, l'esito del riquadro (mockup: «Garantito 2HKO», «2HKO Possibile 37%»).
  const riquadro = defaultMove && ko.stato === 'no' ? riquadroKO(esitoKO(defaultMove.result, voce.def, field, t), t) : null
  return (
    <button ref={rif} type="button" onClick={onApri} aria-haspopup="dialog"
      className="fixed inset-x-0 bottom-0 z-30 grid w-full min-h-11 gap-1 rounded-t-2xl border-t border-line2 bg-gray-900 px-4 pt-2.5 pb-3.5 text-left">
      <span aria-hidden="true" className="mx-auto mb-1 h-1 w-8 rounded bg-gray-600" />
      {seconda ? (
        <span className="flex items-baseline justify-between gap-2 text-sm text-gray-100">
          <span className="truncate">① + ② → {formatPokeName(voce.def.key)}</span>
          <span className="shrink-0 text-xs text-gray-400">{t('ui.detail_cumulative')}</span>
        </span>
      ) : (
        <>
          <span className="flex items-baseline justify-between gap-2 text-sm text-gray-100">
            <span className="truncate">{`${formatPokeName(voce.atk.key)} → ${formatPokeName(voce.def.key)}`}</span>
            {defaultMove && <span className="truncate text-xs text-gray-400 capitalize">{t(`moves.${defaultMove.move}`, { defaultValue: defaultMove.move.replace(/-/g, ' ') })}</span>}
          </span>
          {defaultMove ? (
            <span className="flex items-baseline justify-between gap-2">
              <span className="whitespace-nowrap text-xl font-medium text-gray-100">{`${defaultMove.result.minPct} – ${defaultMove.result.maxPct}%`}</span>
              {ko.stato !== 'no' ? (
                <span className={`text-xs ${ko.stato === 'certo' ? 'text-red-400' : 'text-amber-400'}`}>
                  {ko.stato === 'certo' ? t('ui.ko_certo') : t('ui.ko_possibile', { pct: Math.round(ko.probabilita * 1000) / 10 })}
                </span>
              ) : (
                <span className={`text-right text-xs ${riquadro.cls}`}>
                  {riquadro.valore === '100%' || riquadro.valore === '—' ? riquadro.frase ?? riquadro.testo : `${riquadro.frase ?? riquadro.testo} ${riquadro.valore}`}
                </span>
              )}
            </span>
          ) : <span className="text-xs text-gray-400">{t('ui.no_offensive_moves')}</span>}
        </>
      )}
      <span className="text-xs text-gray-400">{t('ui.detail_tap')}</span>
    </button>
  )
}
