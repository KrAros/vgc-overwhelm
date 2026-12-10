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
import { spriteUrl, fallbackSpriteUrl, itemIconUrl } from '../utils/sprite'
import { calcFinalStat } from '../utils/statCalc'
import pokemonData from '../data/pokemon.json'
import movesData from '../data/moves.json'
import { TYPE_NAMES, TYPE_COLORS, TYPE_HEX } from '../data/typeChart'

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

// ── Freccia «attacca» ─────────────────────────────────────────────────────────

/**
 * Una sola definizione per le due viste del pannello, singola e doppia.
 *
 * Serviva in due punti e il disegno è identico: copiarlo avrebbe creato la
 * seconda copia che questo progetto passa le sessioni a togliere. Cambia solo
 * l'orientamento, che è una classe passata da fuori.
 */
function FrecciaAttacco({ className = '' }) {
  return (
    <svg width="64" height="14" viewBox="0 0 64 14" fill="none" className={className} aria-hidden="true">
      <path d="M0 7 H58 M52 1 L60 7 L52 13" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

// ── Type badge ────────────────────────────────────────────────────────────────

function TypeBadge({ typeIdx }) {
  const { t } = useTranslation()
  const name = TYPE_NAMES[typeIdx] || ''
  const cls  = TYPE_COLORS[name] || 'bg-gray-600 text-white'
  const displayName = t(`types.${name}`, { defaultValue: name })
  return <span className={`text-xs font-bold px-2.5 py-0.5 rounded ${cls}`}>{displayName.toUpperCase()}</span>
}

// ── HpStep — step HP intermedio nel Damage Breakdown ─────────────────────────

/**
 * Da quanti punti salute parte il turno.
 *
 * ─── PERCHÉ NON BASTAVA IL NUMERO ──────────────────────────────────────────
 *
 * Questo nodo diceva «221 HP» anche quando il Pokémon era stato messo a metà
 * nell'editor, perché leggeva il massimo. Corretto il numero, resta il
 * problema di chi legge: «111 HP» da solo non dice se è tanto o poco, e
 * soprattutto non dice che manca qualcosa — il conto dei colpi al KO cambia
 * senza che si veda perché.
 *
 * Scelta di Simone fra tre: la barra mostra il VUOTO. La striscia resta lunga
 * quanto il massimo, la parte già persa si disegna spenta, e la soglia di KO
 * più in basso si sposta da sola. Si vede, invece di leggerlo in una frase.
 *
 * A vita piena la barra non compare affatto: non c'è niente da dire, e il
 * nodo torna esattamente com'era.
 *
 * Il colore è quello della barra dell'editor (`colorePS`), e viene da lì e non
 * da una seconda tavolozza: sono lo stesso fatto guardato in due schermate, e
 * due verdi diversi per lo stesso 50% sarebbero una domanda per chi legge.
 */
function PsDiPartenza({ psIniziali, defHP, nome }) {
  const { t } = useTranslation()
  const ferito = psIniziali < defHP
  return (
    <>
      <div className="text-xs text-gray-400 uppercase tracking-wide leading-tight">{t("report.start")}</div>
      <div className="text-xs text-gray-400 capitalize leading-tight truncate w-full text-center">{nome}</div>
      <div className="text-xs font-bold text-white mt-1 whitespace-nowrap">
        {ferito ? `${psIniziali} / ${defHP}` : defHP} HP
      </div>
      {ferito && (
        <div className="w-full mt-1 h-1.5 rounded-full bg-gray-700 overflow-hidden"
             title={`${psIniziali} / ${defHP} — ${Math.round(psIniziali / defHP * 100)}%`}>
          <div className="h-full rounded-full"
               style={{ width: `${(psIniziali / defHP) * 100}%`, backgroundColor: colorePS(psIniziali, defHP) }} />
        </div>
      )}
    </>
  )
}

function HpStep({ range, defKey }) {
  const { t } = useTranslation()
  return (
    <>
      <span className="text-gray-400 shrink-0 mb-8">→</span>
      <div className="flex flex-col items-center shrink-0 w-17">
        <div className="h-10 flex items-center justify-center mb-2">
          <div className="relative inline-block">
            <img
              src={spriteUrl(defKey)}
              alt={defKey}
              className="w-10 h-10 object-contain"
              onError={e => { const fb = fallbackSpriteUrl(defKey); if (fb && e.target.src !== fb) e.target.src = fb; else e.target.style.display='none' }}
            />
            <span className="absolute bottom-0 right-0 text-xs leading-none">❤️</span>
          </div>
        </div>
        <div className="text-xs text-gray-400 uppercase tracking-wide leading-tight">{t("report.hp")}</div>
        <div className="text-xs font-bold text-gray-200 mt-1 whitespace-nowrap">
          {range[0] === range[1] ? range[0] : `${range[0]}–${range[1]}`}
        </div>
      </div>
    </>
  )
}

// ── Le voci di fine turno ─────────────────────────────────────────────────────
//
// `calcEOT` torna una LISTA di voci — sabbia, Avanzi, e da oggi le cinque
// abilita' che muovono i PS — con il segno gia' dentro. Qui si decide soltanto
// come si chiamano e che faccia hanno.
//
// Prima erano tre elenchi scritti a mano: la barra narrativa, la catena dei PS
// e `smogonString`. Ognuno sapeva di due voci, e con sette sarebbero stati tre
// elenchi liberi di divergere.

/** L'emoji per famiglia di meteo. Le voci di stato non ne hanno. */
const EMOJI_METEO = { sun: '☀️', rain: '🌧', snow: '❄️', sand: '🌪' }

/**
 * Le voci che non sono né meteo né strumento né abilità: i tre stati che a
 * fine turno tolgono PS. Nome breve, nome esteso, emoji.
 *
 * Stanno in una tabella e non in una catena di ternari perché sono tre e
 * domani potrebbero essere quattro — e perché i nomi degli stati (`statuses.*`)
 * sono aggettivi, «Bruciato», che accanto a «−11 HP» leggono male: qui servono
 * i sostantivi.
 */
const VOCI_DI_STATO = {
  'burned':         { breve: 'report.burn',   esteso: 'eot.burn_damage',   emoji: '🔥' },
  'poisoned':       { breve: 'report.poison', esteso: 'eot.poison_damage', emoji: '☠️' },
  'badly-poisoned': { breve: 'report.toxic',  esteso: 'eot.toxic_damage',  emoji: '☠️' },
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

/** L'icona: lo strumento ha la sua, il resto e' un'emoji per meteo o il veleno. */
function IconaVoce({ voce, classe, classeImg }) {
  if (voce.chiave === 'leftovers') {
    return <img src={itemIconUrl('leftovers')} alt="" className={classeImg}
      onError={e => { e.target.style.display = 'none' }} />
  }
  const emoji = voce.chiave === 'sand' ? EMOJI_METEO.sand
    : VOCI_DI_STATO[voce.chiave] ? VOCI_DI_STATO[voce.chiave].emoji
    : (EMOJI_METEO[voce.meteo] ?? '☠️')
  const colore = voce.chiave === 'sand' ? 'text-[#c2a139]' : ''
  return <span className={`${classe} ${colore}`}>{emoji}</span>
}

// ── Turn narrative bar ────────────────────────────────────────────────────────

function TurnNarrative({ voci, sitrus, sitrusText, endOfTurnInfo, activeMove, defHP }) {
  const { t } = useTranslation()
  const steps = []

  // 1. Mossa (avviene per prima nel turno)
  steps.push(
    <span key="move" className="flex items-center gap-1.5 text-gray-300 text-xs font-medium">
      ⚔️ <span className="capitalize">{t(`moves.${activeMove}`, { defaultValue: activeMove?.replace(/-/g, ' ') })}</span>
    </span>
  )

  // 2. Sitrus Berry (si attiva subito dopo il colpo se HP ≤ 50%)
  if (sitrus) {
    steps.push(
      <span key="sitrus" className="flex items-center gap-1.5 text-green-400 text-xs font-medium">
        <img src={itemIconUrl('sitrus berry')} alt="" className="w-4 h-4 object-contain" onError={e => { e.target.style.display = 'none' }} />
        <span>{t("eot.sitrus_recovery")}</span>
      </span>
    )
  }

  // 3. Fine turno: una voce per passo, nell'ordine in cui `calcEOT` le mette.
  //
  // Erano due `if` scritti a mano, sabbia e Avanzi, e il nome del difensore
  // compariva solo nel primo: la sabbia diceva «Garchomp subisce 6,2%», gli
  // Avanzi «Avanzi +6,2%». Adesso le voci sono sette e la forma e' una sola —
  // il nome della voce, il segno, la percentuale — perche' sette righe diverse
  // sarebbero sette occasioni di scriverne una storta.
  for (const voce of voci) {
    const pct = Math.floor(Math.abs(voce.hp) / defHP * 1000) / 10
    const cura = voce.hp >= 0
    steps.push(
      <span key={`eot-${voce.chiave}`} className={`flex items-center gap-1.5 text-xs font-medium ${cura ? 'text-green-400' : 'text-red-400'}`}>
        <IconaVoce voce={voce} classe="" classeImg="w-4 h-4 object-contain" />
        <span>{nomeVoce(voce, t)} {cura ? '+' : '−'}{pct}%</span>
      </span>
    )
  }

  // 5. Risultato
  const resultText = sitrus ? sitrusText : endOfTurnInfo?.text
  if (resultText) {
    steps.push(
      <span key="result" className="flex items-center gap-1.5 font-bold text-orange-400 text-xs">
        🎯 <span>{resultText}</span>
      </span>
    )
  }

  if (steps.length <= 1) return null

  return (
    <div className="flex items-center gap-3 flex-wrap px-5 py-3 bg-black/30 border-b border-gray-700/20">
      {steps.map((step, i) => (
        <span key={i} className="flex items-center gap-3">
          {step}
          {i < steps.length - 1 && <span className="text-gray-400 text-base font-light">›</span>}
        </span>
      ))}
    </div>
  )
}

// ── CopyCalcButton ────────────────────────────────────────────────────────────

function CopyCalcButton({ smogon }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => navigator.clipboard.writeText(smogon).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) })}
      aria-label={t("report.copy_calc_aria")}
      className={`text-gray-400 hover:text-white text-xs px-2.5 py-1 rounded border transition-colors flex items-center gap-1 ${
        copied ? 'border-teal-600/50 text-teal-300' : 'border-gray-700/50 hover:border-gray-500'
      }`}
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
      </svg>
      {copied ? 'Copied' : t('report.copy_calc')}
    </button>
  )
}

// ── MoveCard NCP style ────────────────────────────────────────────────────────

// Esportata per `pannelloFineTurno.test.jsx`, che la monta da sola con un
// `field` scritto a mano. Il pannello intero non e' montabile in un test: il
// meteo lo legge dallo store, e in SSR Zustand serve lo stato INIZIALE, non
// quello impostato dal test. Qui il campo arriva come proprieta', e la catena
// del fine turno si vede davvero disegnata.
export function MoveCard({ atk, def, move, result, field = {}, computedMoves, activeMoveKey, onMoveSelect }) {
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
  // KO: dieci colpi da 10-13 non sono un colpo da 100-130, e moltiplicare i
  // roll darebbe una probabilità sbagliata in un modo che sembra plausibile.
  //
  // `?? 1` perché un risultato di immunità esce da un `return` anticipato e
  // non porta il campo: lì il danno è zero e il numero di colpi non conta.
  const rolls  = result.rolls
  const colpi  = result.colpi ?? 1
  // Parental Bond: i due colpi hanno numeri diversi, quindi non basta contarli.
  const rollsFiglio = result.rollsFiglio ?? null
  // ══ DUE NUMERI, DUE SIGNIFICATI ═══════════════════════════════════════════
  //
  // `defHP`      il MASSIMO. E' il denominatore delle percentuali, e il tetto
  //              di ogni cura: la Baccarancia ne ridà un quarto, e nessuno
  //              guarisce sopra il proprio massimo.
  // `psIniziali` quelli CORRENTI, cioè da dove parte questo turno. Sono la
  //              soglia del KO, e quanti colpi servono.
  //
  // ─── PERCHE' ERANO UNO SOLO, E COSA SBAGLIAVA ────────────────────────────
  //
  // Questo pannello usava `defHP` in tutti e trentacinque i punti in cui tocca
  // i punti salute, compresi quelli che chiedono «quanti ne restano». La cella
  // della matrice invece leggeva `defPS` da quando esiste il verdetto a tre
  // stati. Sullo stesso identico attacco dicevano due cose diverse:
  //
  //   Amoonguss a 111/221 PS, Terremoto di Garchomp
  //     la cella:      KO?  13%
  //     il pannello:   2HKO  2,3%,  con la barra che parte da 221
  //
  // La regola per dividerli è quella già presa per il verdetto: la percentuale
  // del danno resta sul MASSIMO — così le celle si confrontano fra loro — e il
  // KO guarda il RESIDUO. Qui non era mai stata applicata.
  const defHP = result.defHP
  const psIniziali = result.defPS ?? defHP
  // La Baccarancia conta solo se il Pokémon al colpo peggiore sopravvive, e
  // «sopravvive» si misura sui punti salute che ha, non sul massimo. Sta qui
  // e non venti righe più su perché ha bisogno di `psIniziali`.
  const hasSitrus = def.item === 'sitrus berry' && result.minDmg < psIniziali
  const defTypes = pokemonData[def.key]?.type || []
  // Due valori e non uno, e la differenza e' l'iride:
  //
  //   `eot`        il delta del turno UNO. La catena dei PS disegna un turno,
  //                e la riga «Fine turno: −11» ne nomina uno.
  //   `eotAlTurno` la successione. Chi conta i turni al KO deve sapere che al
  //                terzo l'iride toglie 34 e non 11.
  //
  // Per tutto il resto le due cose coincidono, ed e' il caso normale.
  const { voci, eotNet: eot, eotAlTurno } = calcEOT(def, defHP, field.weather, defTypes)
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

  const endOfTurnInfo = (() => {
    if (result.minPct >= 100) return null

    const best = findBestNHKO(rolls, psIniziali, eotAlTurno, { colpiPerTurno: colpi, rollsFiglio })
    if (!best || best.hits === 1) return null

    // ─── L'ETICHETTA LA COMPONE IL BADGE, NON QUESTA FUNZIONE ─────────────
    //
    // Qui c'era `const label = \`${best.hits}HKO\`` e il badge poi ci
    // attaccava davanti «Garantito» oppure niente. Da quel «niente» nasceva
    // il difetto che Simone ha visto: «54,3% · 2HKO» accanto a
    // «93,8% · 1HKO Chance», cioè la stessa cosa detta in due modi, e uno dei
    // due senza la parola che dice che è una probabilità.
    //
    // Adesso viaggia il NUMERO, e la frase la sceglie chi la scrive, da una
    // stringa tradotta per lingua. Serve: l'italiano vuole «2HKO Possibile»
    // e «Garantito 2HKO» — aggettivo dopo, avverbio prima — e nessun ordine
    // fisso è naturale in tutt'e due le lingue.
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

  // Rock Head lo azzera sulle dieci di tipo `damage`. La decisione sta in
  // `contraccolpoDaMostrare`, non qui, perche' cosi' e' provabile senza
  // montare il componente — e perche' e' una scelta aggiudicata, non una
  // trascrizione, e va scritta dove si legge il perche'.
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
      // Era scritto in inglese dentro il JSX. Non e' un difetto nuovo: sono
      // 13 le mosse con contraccolpo, 10 di tipo `damage` — Flare Blitz, Brave
      // Bird, Volt Tackle e le altre lo mostravano gia' cosi' a un utente
      // italiano. L'ho trovato solo perche' Light of Ruin, aggiunta oggi, e'
      // l'undicesima.
      //
      // (La prima versione di questo commento diceva «nessuna mossa lo aveva»:
      //  asserzione scritta senza contarla, e falsa.)
      recoilInfo = t('report.recoil', { valore: `${minPct} - ${maxPct}` })
    } else {
      recoilInfo = t('report.recoil', { valore: Math.floor(rNum / rDen * 1000) / 10 })
    }
  }

  // ─── «UCCIDE?» SI CHIEDE AI PUNTI SALUTE, NON ALLA PERCENTUALE ───────────
  //
  // Erano `minPct >= 100` e `maxPct >= 100`, cioè il 100% del MASSIMO. Su un
  // bersaglio a metà vita rispondevano tutt'e due «no», e il pannello non
  // mostrava né «2HKO» né «1HKO chance»: il riquadro del verdetto restava
  // vuoto. L'ho visto provando una mutazione, non rileggendo il codice — la
  // prima stesura di questa correzione lasciava proprio questo buco.
  const isOHKO = result.minDmg >= psIniziali
  const hasOHKOChance = !isOHKO && result.maxDmg >= psIniziali
  const moveData = movesData[move]
  const isSpread = moveData?.spread === true
  // % chance OHKO reale
  const ohkoChanceRolls = rolls.filter(r => r >= psIniziali).length
  const ohkoPct = Math.round(ohkoChanceRolls / rolls.length * 1000) / 10

  const atkPokeData = pokemonData[atk.key]
  const defPokeData = pokemonData[def.key]
  const atkTypes2 = atkPokeData?.type || []
  const defTypes2 = defPokeData?.type || []

  // Roll KO count per la barra segmentata
  const segColors = rolls.map(r => r >= psIniziali)

  return (
    <div>
      {/* ═══ CARD 1: MATCHUP ═══ */}
      <div className="bg-gray-900 rounded-xl border border-gray-700/40 overflow-hidden mb-3">
        {/* Label + Copy — prima riga della card. «Chiudi» sta nell'ospite (PannelloDettaglio). */}
        <div className="flex items-center justify-between px-4 pt-2.5 pb-2 border-b border-gray-700/20">
          <span className="text-xs tracking-[0.2em] text-gray-400 uppercase font-bold">{t("report.selected_matchup")}</span>
          <div className="flex items-center gap-1.5">
            <CopyCalcButton smogon={smogon} />
          </div>
        </div>

        {/* Header: [atk] ⚡→ [def] | [move info] | [buttons] — stacked su mobile */}
        <div className="flex flex-col @min-[1024px]:flex-row @min-[1024px]:items-center px-4 @min-[1024px]:px-5 py-4 gap-4 @min-[1024px]:gap-0">

          {/* Attaccante */}
          <div className="flex items-center justify-center @min-[1024px]:justify-start gap-3 shrink-0">
            <div className="w-18 h-18 @min-[1024px]:w-26 @min-[1024px]:h-26 bg-gray-800/60 rounded-full flex items-center justify-center border-2 shrink-0 overflow-hidden" style={{borderColor: TYPE_HEX[TYPE_NAMES[atkTypes2[0]]] || '#4b5563'}}>
              <img
                src={spriteUrl(atk.key)}
                alt={atk.key}
                className="w-16 h-16 @min-[1024px]:w-24 @min-[1024px]:h-24 object-contain"
                onError={e => { const fb = fallbackSpriteUrl(atk.key); if (fb && e.target.src !== fb) e.target.src = fb; else e.target.style.display='none' }}
              />
            </div>
            <div>
              <div className="text-base font-bold text-white uppercase tracking-wide leading-tight mb-1.5">
                {atk.key.replace(/-/g, ' ').toUpperCase()}
              </div>
              <div className="flex gap-1">
                {atkTypes2.map(t => <TypeBadge key={t} typeIdx={t} />)}
              </div>
            </div>
          </div>

          {/* Freccia. Su telefono i due Pokémon sono IMPILATI, uno sopra
              l'altro, quindi una freccia orizzontale indica una direzione che
              sullo schermo non esiste: l'avversario sta sotto, non a destra.
              `rotate-90` la fa puntare in basso, `@min-[1024px]:rotate-0` la rimette
              orizzontale quando i due tornano affiancati.

              `h-10` sul contenitore serve perché una rotazione non cambia il
              riquadro di layout: senza, la freccia verticale sborderebbe dal
              proprio spazio alto 9 px e finirebbe sopra i nomi. */}
          <div className="flex items-center justify-center px-2 @min-[1024px]:px-6 shrink-0 h-10 @min-[1024px]:h-auto">
            <FrecciaAttacco className="w-10 @min-[1024px]:w-16 rotate-90 @min-[1024px]:rotate-0" />
          </div>

          {/* Difensore */}
          <div className="flex items-center justify-center @min-[1024px]:justify-start gap-3 shrink-0">
            <div className="w-18 h-18 @min-[1024px]:w-26 @min-[1024px]:h-26 bg-gray-800/60 rounded-full flex items-center justify-center border-2 shrink-0 overflow-hidden" style={{borderColor: TYPE_HEX[TYPE_NAMES[defTypes2[0]]] || '#4b5563'}}>
              <img
                src={spriteUrl(def.key)}
                alt={def.key}
                className="w-16 h-16 @min-[1024px]:w-24 @min-[1024px]:h-24 object-contain"
                onError={e => { const fb = fallbackSpriteUrl(def.key); if (fb && e.target.src !== fb) e.target.src = fb; else e.target.style.display='none' }}
              />
            </div>
            <div>
              <div className="text-base font-bold text-white uppercase tracking-wide leading-tight mb-1.5">
                {def.key.replace(/-/g, ' ').toUpperCase()}
              </div>
              <div className="flex gap-1">
                {defTypes2.map(t => <TypeBadge key={t} typeIdx={t} />)}
              </div>
            </div>
          </div>

          {/* Separatore verticale */}
          <div className="hidden @min-[1024px]:block w-px bg-gray-700/40 mx-6 self-stretch" />

          {/* Mossa selezionata e riquadro KO, AFFIANCATI su telefono.

              `@min-[1024px]:contents` è la chiave: sotto i 1024 px questo contenitore
              mette i due elementi in riga; sopra, `display: contents` lo fa
              sparire dall'albero di layout e i due tornano figli diretti
              dell'intestazione, esattamente com'erano. Il desktop non cambia
              di un pixel e non c'è una seconda copia del markup. */}
          <div className="flex items-center gap-3 @min-[1024px]:contents">

          {/* Mossa selezionata */}
          <div className="flex-1 min-w-0">
            <div className="text-xs text-gray-400 uppercase tracking-[0.12em] font-semibold mb-1">{t("report.selected_move")}</div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <div className="text-lg font-bold text-white uppercase tracking-wide leading-tight">
                {t(`moves.${move}`, { defaultValue: move.replace(/-/g, ' ') })}
                {recoilInfo && <span className="text-orange-400 text-xs font-normal ml-2 normal-case tracking-normal">({recoilInfo})</span>}
              </div>
              {isSpread && (
                <span className="text-xs text-purple-400 font-bold uppercase tracking-widest border border-purple-700/40 rounded px-1.5 py-0.5">🌀 Spread</span>
              )}
            </div>
            <div className="text-2xl @min-[1024px]:text-3xl font-bold text-white leading-tight tracking-tight mt-1">{result.minPct} – {result.maxPct}%</div>
            <div className="text-xs text-gray-400 mt-1">{result.minDmg} – {result.maxDmg} HP</div>
          </div>

          {/* Colonna destra: badge KO — dimensioni uniformi, centrato */}
          <div className="shrink-0 flex flex-col items-end justify-center @min-[1024px]:self-center">
            {isOHKO ? (
              <div className="border-2 border-red-500/70 rounded-xl px-3 @min-[1024px]:px-5 py-3 @min-[1024px]:py-4 text-center bg-red-950/30 w-28 @min-[1024px]:w-36">
                <div className="text-3xl font-black text-red-400 leading-tight">100%</div>
                <div className="text-xs font-bold text-red-400 uppercase tracking-widest mt-1">{t('eot.hko_garantito', { n: 1 })}</div>
              </div>
            ) : hasOHKOChance ? (
              <div className="border-2 border-orange-500/60 rounded-xl px-3 @min-[1024px]:px-5 py-3 @min-[1024px]:py-4 text-center bg-orange-950/20 w-28 @min-[1024px]:w-36">
                <div className="text-3xl font-black text-orange-400 leading-tight">{ohkoPct}%</div>
                {/* Era «1HKO Chance» scritto a mano nel JSX: in inglese anche
                    per chi legge in italiano. Adesso è una stringa tradotta,
                    la stessa che usa il caso a più colpi qui sotto. */}
                <div className="text-xs font-bold text-orange-400 uppercase tracking-widest mt-1">{t('eot.hko_possibile', { n: 1 })}</div>
              </div>
            ) : endOfTurnInfo ? (
              <div className="border-2 border-yellow-600/40 rounded-xl px-3 @min-[1024px]:px-5 py-3 @min-[1024px]:py-4 text-center bg-yellow-950/10 w-28 @min-[1024px]:w-36">
                <div className="text-2xl font-black text-yellow-300 leading-tight">
                  {endOfTurnInfo.pct ? `${endOfTurnInfo.pct}%` : '100%'}
                </div>
                {/* ─── LA STESSA FRASE DEGLI ALTRI DUE CASI ────────────────
                    Qui il ramo senza `guaranteed` mostrava il solo «2HKO», e
                    accanto un 54,3% che non si capiva a cosa si riferisse.
                    Adesso dice «2HKO Possibile», come «1HKO Possibile» due
                    riquadri più su.

                    La coda «dopo la sabbia» resta separata: è il contesto, non
                    il verdetto, e prima veniva ritagliata dal testo con due
                    espressioni regolari — una delle quali cercava la parola
                    inglese «Guaranteed» e quindi non funzionava in italiano. */}
                <div className="text-xs font-semibold text-yellow-400 leading-tight mt-1 px-1">
                  {endOfTurnInfo.hits
                    ? t(endOfTurnInfo.guaranteed ? 'eot.hko_garantito' : 'eot.hko_possibile', { n: endOfTurnInfo.hits })
                    : endOfTurnInfo.text}
                  {endOfTurnInfo.hits && endOfTurnInfo.coda
                    ? ` ${t('eot.after')} ${endOfTurnInfo.coda}`
                    : ''}
                </div>
              </div>
            ) : (
              <div className="border-2 border-gray-600/30 rounded-xl px-3 @min-[1024px]:px-5 py-3 @min-[1024px]:py-4 text-center bg-gray-800/30 w-28 @min-[1024px]:w-36">
                <div className="text-2xl font-black text-gray-400 leading-tight">—</div>
                <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">{t('report.no_ko_in_n', { turni: MAX_HITS })}</div>
              </div>
            )}
          </div>

          </div>
        </div>

        {/* Barra narrativa turno */}
        <TurnNarrative
          voci={voci}
          sitrus={sitrus}
          sitrusText={sitrus ? formatSummary(sitrus.summary) : null}
          endOfTurnInfo={endOfTurnInfo}
          activeMove={move}
          defHP={defHP}
        />

        {/* 4 bottoni mossa. Una colonna sotto 480 px di pannello: la parola più larga fra i nomi di mossa (20 px) è «Megassorbimento», 171 px, e a due colonne il nome ha 101-131 px (misurato). A 480 px ne ha 172. */}
        {computedMoves && (
          <div className="grid grid-cols-1 @min-[480px]:grid-cols-2 @min-[1024px]:grid-cols-4 gap-2 px-4 py-3 border-t border-gray-700/20">
            {computedMoves.map(({ move: mv, result: res }) => {
              const isActive = mv === activeMoveKey
              const mData = movesData[mv]
              const effectiveTypeIdx = res.effectiveMoveType ?? ((mv === 'weather ball' && res.weatherBallType != null) ? res.weatherBallType : mData?.type)
              const moveTypeName = TYPE_NAMES[effectiveTypeIdx] || 'Normal'
              const typeColor = TYPE_HEX[moveTypeName] || '#6b7280'
              const hasKO = res.maxPct >= 100
              const isHigh = res.maxPct >= 50
              const pctColor = hasKO ? '#f87171' : isHigh ? '#fb923c' : 'var(--text-primary)'
              const isStatus = mData?.category === 2
              return (
                <button
                  key={mv}
                  type="button"
                  onClick={() => onMoveSelect(mv)}
                  style={{ borderLeftColor: typeColor }}
                  className={`text-left rounded-lg border border-gray-700/40 border-l-[3px] bg-gray-800/30 px-3 py-2 transition-colors ${isActive ? 'ring-1 ring-teal-400 bg-teal-950/20' : 'hover:bg-gray-800/60'}`}
                >
                  {/* Niente `truncate` qui. Il nome della mossa è il contenuto
                      più utile del pannello, e su telefono era quello
                      illeggibile: a 360 px il bottone ha ~124 px utili e
                      «Lanciafiamme» a 20 px ne chiede 132.

                      Rimpicciolire il carattere avrebbe corretto QUESTA mossa e
                      non la classe: il nome più lungo in italiano è «Adesso
                      Faccio sul Serio», 23 caratteri, che chiederebbe ~250 px —
                      nessuna dimensione leggibile lo fa entrare. Misurato su
                      tutte e 809 le mosse, non stimato sull'esempio a portata.

                      Andare a capo invece vale per ogni nome e per entrambe le
                      lingue. `break-words` serve per i nomi che sono una parola
                      sola: «Elettrocannone» non ha spazi dove spezzarsi. */}
                  <div className="text-[20px] text-gray-300 capitalize break-words mb-1">{t(`moves.${mv}`, { defaultValue: mv.replace(/-/g, ' ') })}</div>
                  <div className="flex items-center justify-between gap-1">
                    <div className="text-[13px] font-semibold" style={{ color: isStatus ? 'var(--text-muted)' : pctColor }}>
                      {isStatus ? '—' : `${res.minPct}–${res.maxPct}%`}
                    </div>
                    <span
                      className="text-xs font-bold px-1 py-0.5 rounded shrink-0"
                      style={{ background: typeColor + '33', color: typeColor }}
                    >
                      {t(`types.${moveTypeName}`, { defaultValue: moveTypeName }).toUpperCase()}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* ═══ CARD 2 + 3: BREAKDOWN | ROLLS ═══ */}
      <div className="grid grid-cols-1 @min-[1024px]:grid-cols-[1fr_1fr] gap-3">

        {/* CARD 2: Breakdown Turno — logica differenziata per KO/EOT/no-EOT */}
        {(() => {
          // La Baccarancia ridà un quarto del MASSIMO, non del residuo, e il
          // tetto di ogni cura resta il massimo: sono le due cose per cui
          // `defHP` continua a comparire qui sotto.
          const sitrusHeal = Math.floor(defHP * 0.25)
          // La catena invece parte da dove il Pokémon è messo adesso.
          let hpMin = Math.max(0, psIniziali - result.maxDmg)
          let hpMax = Math.max(0, psIniziali - result.minDmg)
          const hpAfterMove = [hpMin, hpMax]
          if (sitrus) { hpMin = Math.min(hpMin + sitrusHeal, defHP); hpMax = Math.min(hpMax + sitrusHeal, defHP) }
          const hpAfterSitrus = [hpMin, hpMax]
          // Un passo per voce, nell'ordine di `calcEOT`. Erano due `if` scritti
          // a mano e due variabili — `hpAfterSand`, `hpAfterLefto` — e la
          // riga del risultato in fondo doveva sapere quale delle due era
          // l'ultima viva, con un ternario a tre rami. Adesso l'ultima e'
          // l'ultima della lista, e la catena regge sette voci come ne reggeva
          // due.
          //
          // `reduce` e non `map` con due variabili che si riassegnano: il
          // lint di React vieta la riassegnazione dopo il render, e ha
          // ragione — la catena e' un accumulo, e scritta cosi' lo dice.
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

          // Caso 1: KO garantito — catena corta, no EOT, centrata verticalmente
          if (isOHKO) {
            return (
              <div id="damage-breakdown-card" className="bg-gray-900 rounded-xl border border-gray-700/40 px-5 py-4 flex flex-col">
                <div className="text-xs tracking-[0.15em] text-gray-400 uppercase font-semibold mb-4">{t("report.turn_breakdown")}</div>
                {/* Le due colonne laterali possono stringersi: nel pannello da 324 px (721) la riga sbordava di 5 px. */}
                <div className="flex-1 flex items-center justify-center gap-3">
                  <div className="flex flex-col items-center min-w-0 w-20">
                    <span className="text-3xl mb-2">❤️</span>
                    <PsDiPartenza psIniziali={psIniziali} defHP={defHP} nome={def.key.split('-')[0]} />
                  </div>
                  <span className="text-gray-400 mb-4">→</span>
                  <div className="flex flex-col items-center shrink-0 w-23">
                    <span className="text-3xl mb-2">⚔️</span>
                    <div className="text-xs text-gray-400 uppercase tracking-wide text-center w-full">{t(`moves.${move}`, { defaultValue: move.replace(/-/g, ' ') })}</div>
                    <div className="text-xs font-bold text-red-300 mt-1 whitespace-nowrap">−{result.minDmg}–{result.maxDmg}</div>
                  </div>
                  <span className="text-gray-400 mb-4">→</span>
                  <div className="flex flex-col items-center min-w-0 w-20 text-center">
                    <span className="text-3xl mb-2">💀</span>
                    <div className="text-xs text-gray-400 uppercase tracking-wide">KO</div>
                    <div className="text-xs font-bold text-red-400 mt-1">0 HP</div>
                  </div>
                </div>
              </div>
            )
          }

          // Caso 2: KO chance o no KO — titolo sempre "Breakdown Turno"
          const cardTitle = t("report.turn_breakdown")

          return (
            <div id="damage-breakdown-card" className="bg-gray-900 rounded-xl border border-gray-700/40 px-5 py-4">
              <div className="text-xs tracking-[0.15em] text-gray-400 uppercase font-semibold mb-4">{cardTitle}</div>
              {/* Su telefono i passi VANNO A CAPO invece di scorrere.

                  Prima erano tre cose insieme, e insieme facevano un difetto:
                  il contenitore scorreva in orizzontale, la barra di
                  scorrimento era nascosta (`scrollbarWidth: none`), e
                  `justify-center` spingeva il contenuto in eccesso fuori da
                  ENTRAMBI i lati. Nella foto di Simone si leggeva «TART» a
                  sinistra e «RESUL» a destra: non era testo troncato, era la
                  striscia intera tagliata ai due capi — e con `justify-center`
                  la parte a sinistra non si raggiunge nemmeno scorrendo.

                  Il criterio del testo tagliato non poteva vederlo: esclude
                  apposta i contenitori con `overflow-x: auto`, classificandoli
                  come scorrimento voluto. Qui lo scorrimento c'era, la
                  volontà no.

                  Da 1024 px di contenitore (`@min-[1024px]`) in su nulla cambia: i passi stanno in riga e il
                  contenitore torna a scorrere se serve. */}
              <div className="flex flex-wrap @min-[1024px]:flex-nowrap items-center justify-center gap-1.5 @min-[1024px]:overflow-x-auto pb-1" style={{scrollbarWidth:'none'}}>

                {/* Start */}
                <div className="flex flex-col items-center shrink-0 w-20">
                  <div className="h-10 flex items-center justify-center mb-2">
                    <span className="text-3xl">❤️</span>
                  </div>
                  <PsDiPartenza psIniziali={psIniziali} defHP={defHP} nome={def.key.split('-')[0]} />
                </div>

                {/* 1. Mossa */}
                <span className="text-gray-400 shrink-0 mb-8">→</span>
                <div className="flex flex-col items-center shrink-0 w-23">
                  <div className="h-10 flex items-center justify-center mb-2">
                    <span className="text-3xl">⚔️</span>
                  </div>
                  <div className="text-xs text-gray-400 uppercase tracking-wide leading-tight text-center w-full">{t(`moves.${move}`, { defaultValue: move.replace(/-/g, ' ') })}</div>
                  <div className="text-xs font-bold text-red-300 mt-1 whitespace-nowrap">−{result.minDmg}–{result.maxDmg}</div>
                </div>

                <HpStep range={hpAfterMove} defKey={def.key} />

                {/* EOT visibili solo se rilevanti (no KO diretto) */}

                {/* 2. Sitrus Berry */}
                {sitrus && <>
                  <span className="text-gray-400 shrink-0 mb-8">→</span>
                  <div className="flex flex-col items-center shrink-0 w-20">
                    <div className="h-10 flex items-center justify-center mb-2">
                      <img src={itemIconUrl('sitrus berry')} alt="" className="w-8 h-8 object-contain" onError={e => { e.target.style.display = 'none' }} />
                    </div>
                    <div className="text-xs text-gray-400 uppercase tracking-wide leading-tight text-center">{t("report.sitrus_berry")}</div>
                    <div className="text-xs font-bold text-green-400 mt-1">+{sitrusHeal} HP</div>
                  </div>
                  <HpStep range={hpAfterSitrus} defKey={def.key} />
                </>}

                {/* 3. Il fine turno, una voce per passo */}
                {passi.map(({ voce, range }) => (
                  <Fragment key={`passo-${voce.chiave}`}>
                    <span className="text-gray-400 shrink-0 mb-8">→</span>
                    <div className="flex flex-col items-center shrink-0 w-20">
                      <div className="h-10 flex items-center justify-center mb-2">
                        <IconaVoce voce={voce} classe="text-3xl" classeImg="w-8 h-8 object-contain" />
                      </div>
                      <div className="text-xs text-gray-400 uppercase tracking-wide leading-tight text-center">{nomeVoce(voce, t)}</div>
                      <div className={`text-xs font-bold mt-1 ${voce.hp >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {voce.hp >= 0 ? '+' : '−'}{Math.abs(voce.hp)} HP
                      </div>
                    </div>
                    <HpStep range={range} defKey={def.key} />
                  </Fragment>
                ))}

                {/* 5. Result */}
                <span className="text-gray-400 shrink-0 mb-8">→</span>
                <div className="flex flex-col items-center justify-start shrink-0 w-22 text-center">
                  <div className="h-10 flex items-center justify-center mb-2">
                    <span className="text-3xl">🎯</span>
                  </div>
                  <div className="text-xs text-gray-400 uppercase tracking-wide leading-tight">{t("report.result")}</div>
                  {(() => {
                    if (hasOHKOChance) return (
                      <div className="text-sm font-black mt-1 whitespace-nowrap text-orange-400">{ohkoPct}%</div>
                    )
                    // Mostra % danno finale (dopo tutto l'EOT)
                    const finalRange = passi.length > 0 ? passi[passi.length - 1].range
                      : sitrus ? hpAfterSitrus : hpAfterMove
                    // Quanto ha perso IN QUESTO TURNO — quindi da dove
                    // partiva, non dal massimo — ma espresso in percentuale
                    // del massimo, che è la convenzione di tutta l'app.
                    const minFinalPct = Math.round(Math.max(0, psIniziali - finalRange[1]) / defHP * 1000) / 10
                    const maxFinalPct = Math.round(Math.max(0, psIniziali - finalRange[0]) / defHP * 1000) / 10
                    return (
                      <div className="text-sm font-black mt-1 whitespace-nowrap text-gray-200">
                        {minFinalPct}–{maxFinalPct}%
                      </div>
                    )
                  })()}
                  {hasOHKOChance && <div className="text-xs text-orange-400 leading-tight whitespace-nowrap">1HKO chance</div>}
                </div>
              </div>
            </div>
          )
        })()}

        {/* CARD 3: Damage Rolls */}
        <div id="damage-rolls-card" className="bg-gray-900 rounded-xl border border-gray-700/40 px-5 py-4">
          <div className="text-xs tracking-[0.15em] text-gray-400 uppercase font-semibold mb-3">{t("report.damage_rolls")}</div>

          {/* Roll chips */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            {rolls.map((r, i) => (
              <span
                key={i}
                className={`text-xs px-2.5 py-1 rounded font-mono font-semibold ${
                  r >= psIniziali
                    ? 'bg-red-950/60 text-red-300 border border-red-700/40'
                    : 'bg-gray-800 text-gray-300 border border-gray-700/40'
                }`}
              >
                {r}
              </span>
            ))}
          </div>

          {/* Barra segmentata MIN/MAX */}
          <div className="flex items-center gap-3">
            <div className="text-left shrink-0">
              <div className="text-xs text-gray-400 uppercase">{t("report.min")}</div>
              <div className="text-sm font-bold text-gray-200">{result.minDmg}</div>
            </div>
            <div className="flex-1 flex gap-0.75">
              {segColors.map((isKO, i) => (
                <div
                  key={i}
                  className={`h-2.5 flex-1 rounded-sm ${isKO ? 'bg-purple-500' : 'bg-gray-700/70'}`}
                />
              ))}
            </div>
            <div className="text-right shrink-0">
              <div className="text-xs text-gray-400 uppercase">{t("report.max")}</div>
              <div className="text-sm font-bold text-gray-200">{result.maxDmg}</div>
            </div>
          </div>
          <div className="text-center mt-2">
            <span className="text-xs font-semibold text-purple-400 uppercase tracking-[0.08em]">{t('report.ko_threshold')}: ≥ {psIniziali} HP</span>
          </div>
        </div>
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

function SinglePanel({ entry }) {
  const { t } = useTranslation()
  const { atk, def } = entry
  const { field, computedMoves, defaultMove } = useMosseCalcolate(entry)

  const [selectedMove, setSelectedMove] = useState(null)
  const activeMoveKey = selectedMove || defaultMove?.move
  const active = computedMoves.find(m => m.move === activeMoveKey) || defaultMove

  if (computedMoves.length === 0) return <div className="text-gray-400 text-xs p-4">{t("ui.no_offensive_moves")}</div>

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
    />
  ) : null
}

// ── CumulativePanel ───────────────────────────────────────────────────────────

export function CumulativePanel({ entries }) {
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
    // e la risposta dipende da quanti punti salute ha ADESSO — che è il caso
    // per cui questo pannello esiste, due attacchi sullo stesso bersaglio.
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
  // SALUTE CHE HA. Guardava `minPct >= 100`, cioè il 100% del massimo: su un
  // bersaglio a metà diceva «no» a due colpi che lo uccidono di sicuro.
  const badge = !cumulative ? null :
    cumulative.minSum >= cumulative.psIniziali ? { text: t('eot.guaranteed') + ' KO', cls: 'bg-green-900/40 border-green-500/50 text-green-300' } :
    cumulative.koOf16 > 0    ? { text: `Likely KO (${cumulative.koOf16}/16)`, cls: 'bg-yellow-900/40 border-yellow-500/50 text-yellow-300' } :
                               { text: t('report.no_ko'), cls: 'bg-gray-800 border-gray-600 text-gray-400' }

  return (
    <div>
      {/* SELECTED MATCHUP label */}
      <div className="mb-2">
        <span className="text-xs tracking-[0.15em] text-gray-400 uppercase font-semibold">{t("report.selected_matchup")}</span>
      </div>

      {/* Card principale: due attaccanti affiancati → difensore */}
      <div className="bg-gray-900 rounded-xl border border-gray-700/40 overflow-hidden mb-3">

        {/* Header: [atk1] + [atk2] → [def]

            Su telefono diventa una colonna centrata che si legge come
            l'equazione che è: attaccante 1, «+», attaccante 2, freccia in
            basso, difensore. La disposizione orizzontale non è un ripiego da
            schermo largo — è la stessa relazione, e in verticale resta
            leggibile perché il «+» e la freccia dicono due cose diverse: il
            primo unisce due pari, la seconda indica un bersaglio.

            Sopra i 1024 px non cambia niente. */}
        <div className="flex flex-col items-center @min-[1024px]:items-center @min-[1024px]:flex-row px-5 py-4 gap-4 border-b border-gray-700/20">

          {/* Attaccanti */}
          <div className="flex flex-col items-center gap-4 @min-[1024px]:flex-row @min-[1024px]:flex-wrap">
            {[entry1, entry2].map((entry, idx) => {
              const atkTypes = pokemonData[entry.atk.key]?.type || []
              const borderColor = TYPE_HEX[TYPE_NAMES[atkTypes[0]]] || '#4b5563'
              const accentCls = idx === 0 ? 'text-teal-300' : 'text-violet-300'
              return (
                <div key={idx} className="flex flex-wrap @min-[1024px]:flex-nowrap items-center justify-center @min-[1024px]:justify-start gap-3 shrink-0">
                  <div className="w-18 h-18 @min-[1024px]:w-20 @min-[1024px]:h-20 bg-gray-800/60 rounded-full flex items-center justify-center border-2 shrink-0 overflow-hidden"
                    style={{ borderColor }}>
                    <img src={spriteUrl(entry.atk.key)} alt={entry.atk.key}
                      className="w-16 h-16 @min-[1024px]:w-18 @min-[1024px]:h-18 object-contain"
                      onError={e => { const fb = fallbackSpriteUrl(entry.atk.key); if (fb && e.target.src !== fb) e.target.src = fb; else e.target.style.display='none' }} />
                  </div>
                  <div>
                    <div className={`text-xs font-bold uppercase tracking-wider mb-1 ${accentCls}`}>
                      {idx === 0 ? t('report.attacker_n', { n: 1 }) : t('report.attacker_n', { n: 2 })}
                    </div>
                    <div className="text-sm font-bold text-white uppercase tracking-wide leading-tight mb-1.5">
                      {entry.atk.key.replace(/-/g, ' ').toUpperCase()}
                    </div>
                    <div className="flex gap-1 flex-wrap">
                      {atkTypes.map(t => <TypeBadge key={t} typeIdx={t} />)}
                    </div>
                  </div>
                  {/* Il «+» esisteva già, ma stava DENTRO la riga del primo
                      attaccante: su telefono finiva a destra del nome, dove
                      non univa niente. `w-full` dentro un contenitore
                      `flex-wrap` lo manda su una riga propria, centrata fra i
                      due attaccanti; `@min-[1024px]:w-auto` lo rimette in linea sopra i
                      1024 px. */}
                  {idx === 0 && (
                    <div className="w-full @min-[1024px]:w-auto flex items-center justify-center px-3 shrink-0 text-gray-400 text-3xl @min-[1024px]:text-xl font-light leading-none">+</div>
                  )}
                </div>
              )
            })}

          </div>

          {/* Separatore */}
          <div className="hidden @min-[1024px]:block w-px bg-gray-700/30 mx-4 self-stretch" />

          {/* Freccia verso il difensore. In questa vista non esisteva: c'era
              solo il separatore verticale qui sopra, che su telefono è
              nascosto. Senza, i tre Pokémon incolonnati non dicevano più chi
              attacca chi. */}
          <div className="@min-[1024px]:hidden flex items-center justify-center h-10 shrink-0">
            <FrecciaAttacco className="w-10 rotate-90" />
          </div>

          {/* Difensore */}
          {(() => {
            const defTypes = pokemonData[def.key]?.type || []
            // Gli stessi due numeri del pannello singolo, presi dallo stesso
            // posto: il risultato del motore, non una seconda lettura dello
            // slot. `cumulative` può non esserci se una delle due mosse non
            // produce un risultato.
            const psMax = cumulative?.defHP ?? 0
            const psOra = cumulative?.psIniziali ?? psMax
            const borderColor = TYPE_HEX[TYPE_NAMES[defTypes[0]]] || '#4b5563'
            return (
              <div className="flex items-center justify-center @min-[1024px]:justify-start gap-3 shrink-0">
                <div className="w-18 h-18 @min-[1024px]:w-20 @min-[1024px]:h-20 bg-gray-800/60 rounded-full flex items-center justify-center border-2 shrink-0 overflow-hidden"
                  style={{ borderColor }}>
                  <img src={spriteUrl(def.key)} alt={def.key}
                    className="w-16 h-16 @min-[1024px]:w-18 @min-[1024px]:h-18 object-contain"
                    onError={e => { const fb = fallbackSpriteUrl(def.key); if (fb && e.target.src !== fb) e.target.src = fb; else e.target.style.display='none' }} />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">{t("report.defender")}</div>
                  <div className="text-sm font-bold text-white uppercase tracking-wide leading-tight mb-1.5">
                    {def.key.replace(/-/g, ' ').toUpperCase()}
                  </div>
                  <div className="flex gap-1 flex-wrap">
                    {defTypes.map(t => <TypeBadge key={t} typeIdx={t} />)}
                  </div>
                  {/* I punti salute, e solo se non sono pieni. Qui non serve
                      nominare il Pokémon: è la sua scheda, con la sua faccia a
                      due centimetri. È il motivo per cui questa riga sta qui e
                      non nella colonna del danno, dove stava prima.

                      Stessa barra del pannello singolo e stessi colori: sono
                      lo stesso fatto in due schermate. */}
                  {psMax > 0 && psOra < psMax && (
                    <div className="mt-1.5 w-28">
                      <div className="text-xs font-bold text-white whitespace-nowrap">
                        {psOra} / {psMax} HP
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-gray-700 overflow-hidden"
                           title={`${Math.round(psOra / psMax * 100)}%`}>
                        <div className="h-full rounded-full"
                             style={{ width: `${(psOra / psMax) * 100}%`, backgroundColor: colorePS(psOra, psMax) }} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })()}

          {/* Separatore */}
          <div className="hidden @min-[1024px]:block w-px bg-gray-700/30 mx-4 self-stretch" />

          {/* Badge danno cumulativo */}
          {cumulative && (
            <div className="shrink-0 w-full text-center @min-[1024px]:w-auto @min-[1024px]:text-right @min-[1024px]:ml-auto">
              <div className="text-xs text-gray-400 uppercase tracking-[0.15em] font-semibold mb-1">{t("report.combined_damage")}</div>
              <div className="text-3xl font-bold text-white tracking-tight">{cumulative.minPct} – {cumulative.maxPct}%</div>
              {/* Il denominatore è il massimo: la percentuale sopra è su
                  quello. Che il bersaglio parta ferito lo dice la SUA scheda,
                  qui accanto — c'era una riga «Inizio: 87 / 185» proprio qui,
                  e in una colonna che parla del danno si leggeva come se fosse
                  un terzo numero dell'attacco. Scelta di Simone: il fatto
                  appartiene al difensore, e sta sul difensore. */}
              <div className="text-xs text-gray-400 mt-0.5">
                {cumulative.minSum} – {cumulative.maxSum} HP / {cumulative.defHP} HP
              </div>
              <div className="mt-2">
                <span className={`inline-block text-xs font-bold px-3 py-1 rounded border ${badge.cls}`}>
                  {cumulative.minSum >= cumulative.psIniziali ? '✓ ' + t('eot.guaranteed') + ' KO' : cumulative.koOf16 > 0 ? `⚡ ${t('report.likely_ko')} (${cumulative.koOf16}/16)` : '✗ ' + t('report.no_ko')}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Bottoni mossa per ogni attaccante */}
        <div className="grid grid-cols-1 @min-[640px]:grid-cols-2 divide-y @min-[640px]:divide-y-0 @min-[640px]:divide-x divide-gray-700/30 border-b border-gray-700/20">
          {[entry1, entry2].map((entry, idx) => {
            const moves = idx === 0 ? moves1 : moves2
            const sel = idx === 0 ? sel1 : sel2
            const setSel = idx === 0 ? setSel1 : setSel2
            const deflt = idx === 0 ? default1 : default2
            const ringCls = idx === 0 ? 'ring-teal-400' : 'ring-violet-400'
            const labelCls = idx === 0 ? 'text-teal-400' : 'text-violet-400'
            return (
              <div key={idx} className="px-4 py-3 space-y-2">
                <div className={`text-xs uppercase tracking-[0.15em] font-semibold ${labelCls}`}>
                  {entry.atk.key.split('-')[0].toUpperCase()} {t('report.moves')}
                </div>
                {/* Una colonna sotto 480 px di pannello: stessa misura dei 4 bottoni sopra (nome a 20 px, parola più larga 171 px). */}
                <div className="grid grid-cols-1 @min-[480px]:grid-cols-2 gap-1.5">
                  {moves.map(({ move: mv, result: res }) => {
                    const isSel = mv === (sel || deflt?.move)
                    const mData = movesData[mv]
                    const effectiveTypeIdx = res.effectiveMoveType ?? ((mv === 'weather ball' && res.weatherBallType != null) ? res.weatherBallType : mData?.type)
                    const moveTypeName = TYPE_NAMES[effectiveTypeIdx] || 'Normal'
                    const typeColor = TYPE_HEX[moveTypeName] || '#6b7280'
                    const hasKO = res.maxPct >= 100
                    const isHigh = res.maxPct >= 50
                    const pctColor = hasKO ? '#f87171' : isHigh ? '#fb923c' : 'var(--text-primary)'
                    const isStatus = mData?.category === 2
                    return (
                      <button key={mv} type="button" onClick={() => setSel(mv)}
                        style={{ borderLeftColor: typeColor }}
                        className={`text-left rounded-lg border border-gray-700/40 border-l-[3px] bg-gray-800/30 px-3 py-2 transition-colors ${isSel ? `ring-1 ${ringCls} bg-teal-950/20` : 'hover:bg-gray-800/60'}`}>
                        {/* Niente `truncate` qui. Il nome della mossa è il contenuto
                      più utile del pannello, e su telefono era quello
                      illeggibile: a 360 px il bottone ha ~124 px utili e
                      «Lanciafiamme» a 20 px ne chiede 132.

                      Rimpicciolire il carattere avrebbe corretto QUESTA mossa e
                      non la classe: il nome più lungo in italiano è «Adesso
                      Faccio sul Serio», 23 caratteri, che chiederebbe ~250 px —
                      nessuna dimensione leggibile lo fa entrare. Misurato su
                      tutte e 809 le mosse, non stimato sull'esempio a portata.

                      Andare a capo invece vale per ogni nome e per entrambe le
                      lingue. `break-words` serve per i nomi che sono una parola
                      sola: «Elettrocannone» non ha spazi dove spezzarsi. */}
                  <div className="text-[20px] text-gray-300 capitalize break-words mb-1">{t(`moves.${mv}`, { defaultValue: mv.replace(/-/g, ' ') })}</div>
                        <div className="flex items-center justify-between gap-1">
                          <div className="text-[13px] font-semibold" style={{ color: isStatus ? 'var(--text-muted)' : pctColor }}>
                            {isStatus ? '—' : `${res.minPct}–${res.maxPct}%`}
                          </div>
                          <span className="text-xs font-bold px-1 py-0.5 rounded shrink-0"
                            style={{ background: typeColor + '33', color: typeColor }}>
                            {t(`types.${moveTypeName}`, { defaultValue: moveTypeName }).toUpperCase()}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        {/* Barra segmentata combinata — stile uguale al singolo */}
        {cumulative && (() => {
          // 16 step uniformi da minSum a maxSum
          const { minSum, maxSum, psIniziali, koOf16 } = cumulative
          const step = (maxSum - minSum) / 15
          const sums = Array.from({ length: 16 }, (_, i) => Math.round(minSum + i * step))
          // segmenti KO sono quelli in fondo (valori più alti >= psIniziali)
          const segColors = Array.from({ length: 16 }, (_, i) => i >= 16 - koOf16)
          return (
            <div className="px-5 py-4 border-b border-gray-700/20">
              <div className="text-xs tracking-[0.15em] text-gray-400 uppercase font-semibold mb-3">{t('report.combined_damage')}</div>

              {/* Chip somme */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {sums.map((s, i) => (
                  <span key={i} className={`text-xs px-2.5 py-1 rounded font-mono font-semibold ${
                    s >= psIniziali
                      ? 'bg-red-950/60 text-red-300 border border-red-700/40'
                      : 'bg-gray-800 text-gray-300 border border-gray-700/40'
                  }`}>
                    {s}
                  </span>
                ))}
              </div>

              {/* Barra MIN/MAX */}
              <div className="flex items-center gap-3">
                <div className="text-left shrink-0">
                  <div className="text-xs text-gray-400 uppercase">{t('report.min')}</div>
                  <div className="text-sm font-bold text-gray-200">{minSum}</div>
                </div>
                <div className="flex-1 flex gap-0.75">
                  {segColors.map((isKO, i) => (
                    <div key={i} className={`h-2.5 flex-1 rounded-sm ${isKO ? 'bg-purple-500' : 'bg-gray-700/70'}`} />
                  ))}
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-gray-400 uppercase">{t('report.max')}</div>
                  <div className="text-sm font-bold text-gray-200">{maxSum}</div>
                </div>
              </div>
              <div className="text-center mt-2">
                <span className="text-xs font-semibold text-purple-400 uppercase tracking-[0.08em]">
                  {t('report.ko_threshold')}: ≥ {psIniziali} HP
                </span>
              </div>
            </div>
          )

        })()}
      </div>

      {/* Stringhe Smogon */}
      <div className="bg-gray-900 rounded-xl border border-gray-700/40 px-5 py-3 space-y-2">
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

// I breakpoint di questo file (`@min-[1024px]:`, `@min-[640px]:`) guardano il
// contenitore (`@container` nell'ospite, PannelloDettaglio), non la finestra:
// il dettaglio vive in una colonna o in un pannello stretti anche su schermi larghi.
export default function ReportPanel({ selection }) {
  const { t } = useTranslation()
  const isDouble = Array.isArray(selection) && selection.length === 2
  const vive = useVociVive(selection)
  if (!selection || selection.length === 0) return null
  const entry1 = vive[0]
  const liveSelection = isDouble ? vive.slice(0, 2) : [entry1]

  return (
    <section aria-label={t("report.damage_report_aria")} className="mb-4">
      {/* Pulsante chiudi fuori dal pannello */}

      {isDouble
        ? <CumulativePanel entries={liveSelection} />
        : <SinglePanel entry={entry1} />
      }
    </section>
  )
}


// ── FasciaDettaglio ───────────────────────────────────────────────────────────

/** Su telefono: il riassunto fisso in basso; toccarlo apre il dettaglio a schermo intero. */
export function FasciaDettaglio({ selection, onApri, rif }) {
  const { t } = useTranslation()
  const [voce, seconda] = useVociVive(selection)
  const { defaultMove } = useMosseCalcolate(voce)
  const ko = defaultMove && verdettoKO(defaultMove.result)
  return (
    <button ref={rif} type="button" onClick={onApri} aria-haspopup="dialog"
      className="fixed inset-x-0 bottom-0 z-30 grid w-full min-h-11 gap-1 rounded-t-2xl border-t border-gray-600 bg-gray-900 px-4 pt-2.5 pb-3.5 text-left">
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
              <span className="text-xl font-semibold text-white">{`${defaultMove.result.minPct} – ${defaultMove.result.maxPct}%`}</span>
              {ko.stato !== 'no' && (
                <span className={`text-xs ${ko.stato === 'certo' ? 'text-red-400' : 'text-amber-400'}`}>
                  {ko.stato === 'certo' ? t('ui.ko_certo') : t('ui.ko_possibile', { pct: Math.round(ko.probabilita * 1000) / 10 })}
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
