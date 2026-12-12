// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { campoAutomatico } from '../lib/condizioni.js'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import useCalcStore from '../store/useCalcStore'
import { formatPokeName, nomeCompleto } from '../utils/nomiPokemon'
import { spriteUrl, fallbackSpriteUrl, itemIconUrl } from '../utils/sprite'
import { costruisciMatrice } from '../lib/matrice'
import { ordineCumulativo, chiaveVoce } from '../lib/ordineCumulativo'
import { creaVoce, prossimaSelezione, selezioneDaIndirizzo, scriviIndirizzo } from '../lib/selezioneVoce'
import { verdettoKO } from '../lib/damage'
import IconaAzione from './editor/IconaAzione.jsx'
import { psMassimi, psCorrenti, colorePS } from '../lib/psSlot'
import useFieldState from '../hooks/useFieldState'
import useBordiScorrimento from '../hooks/useBordiScorrimento'

const toTitleCase = s => s.replace(/(^|-)\w/g, c => c.replace('-', ' ').toUpperCase()).trim()

// Fasce di danno della legenda: pallino col colore del numero, testo t3 (mockup).
const FASCE_LEGENDA = [['bg-green-400', '0–25%'], ['bg-teal-300', '25–50%'], ['bg-orange-400', '50–100%'], ['bg-red-400', '100%+']]

// «Muove per primo». Era l'emoji ⚡, larga 15 px: a 360 px la riga «KO? ⚡ Y»
// chiedeva 53 px in una colonna da 45. Il disegno è lo stesso, largo 8.
const PUNTINA = 'M12 17v5M9 10.8a2 2 0 0 1-1.1 1.8l-1.8.9A2 2 0 0 0 5 15.2V17h14v-1.8a2 2 0 0 0-1.1-1.7l-1.8-.9a2 2 0 0 1-1.1-1.8V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1z'

const Fulmine = () => (
  <svg width="8" height="12" viewBox="0 0 8 12" fill="currentColor" aria-hidden="true" className="block">
    <polygon points="5,0 0,7 3.5,7 2.5,12 8,4.6 4.4,4.6" />
  </svg>
)

// Sul telefono (< 721 px) il «per primo» è un triangolino nell'angolo.
const TRIANGOLO = 'border-t-8 border-l-8 border-t-amber-400 border-l-transparent min-[721px]:hidden'

function immuneLabel(result, t) {
  if (!result?.immune) return null
  if (result.reason === 'ability') {
    return { text: `Immune (${result.abilityName})`, cls: 'text-purple-400' }
  }
  // Meteo estremo: la mossa non viene ridotta, fallisce. Il colore è quello
  // del meteo perché la causa è di campo, non del difensore.
  // La mossa che fallisce da se', senza che il difensore c'entri: oggi solo
  // Dream Eater contro chi non dorme (`calcEngine.js`, `reason: 'move'`).
  if (result.reason === 'move') {
    const mossa = t(`moves.${result.moveName}`, { defaultValue: toTitleCase(result.moveName || '') })
    return { text: t('ui.fails_move', { mossa }), cls: 'text-gray-400' }
  }
  // L'immunita' che viene dallo STRUMENTO e non dall'abilita': oggi solo il
  // Palloncino contro le mosse Terra (`calcEngine.js`, `reason: 'item'`). Il
  // colore e' quello degli strumenti, non quello delle abilita': chi legge deve
  // capire da dove viene lo zero senza aprire il pannello.
  if (result.reason === 'item') {
    const nome = toTitleCase(result.itemName || '')
    return { text: `Immune (${nome})`, cls: 'text-amber-400' }
  }
  if (result.reason === 'weather') {
    const nome = result.weatherName === 'heavy rain' ? 'Heavy Rain' : 'Harsh Sunshine'
    return { text: `Fails (${nome})`, cls: 'text-sky-400' }
  }
  return { text: t('ui.immune_type'), cls: 'text-gray-400' }
}

// ── DamageCell ────────────────────────────────────────────────────────────────


/**
 * ─── LA CELLA NON CALCOLA PIÙ NIENTE ───────────────────────────────────────
 * Prima ogni cella chiamava quattro volte il motore. Ora riceve `cella` già
 * pronta da `lib/matrice.js`, calcolata una volta sola per l'intera griglia
 * dentro un `useMemo` che non dipende dalla selezione.
 *
 * ─── PERCHÉ LE PROP SONO PRIMITIVE ─────────────────────────────────────────
 * `memo` confronta le prop per identità. Prima ne arrivavano tre che erano
 * oggetti nuovi a ogni render — `field`, `fieldReversed` e `selectionState` —
 * più `onSelect`, che era una funzione nuova ogni volta: avvolgere la cella in
 * `memo` senza toccarle non avrebbe evitato un solo render.
 *
 * Quindi la selezione arriva come due stringhe: `dirPrima` e `dirSeconda`
 * valgono 't1'/'t2' se QUESTA cella è la prima o la seconda selezionata, e
 * null altrimenti. Basta a decidere sia l'anello attorno alla cella sia quale
 * delle due metà evidenziare.
 */
/**
 * La frase del verdetto, composta in un posto solo perché la usano il `title`
 * e il nome accessibile — e devono dire la stessa cosa, che è la regola delle
 * due affordance già applicata al badge «non calcolata».
 */
function etichettaKO(t, ko) {
  if (ko.stato === 'certo') return t('ui.ko_certo')
  return t('ui.ko_possibile', { pct: Math.round(ko.probabilita * 1000) / 10 })
}

// ─── Il segno dei punti salute nelle intestazioni ───────────────────────────
//
// Un Pokémon messo al 50% e poi dimenticato cambia il significato di tutta la
// sua riga e di tutta la sua colonna, in silenzio: i suoi Eruption calano, i
// Multiscale si spengono, i Crush Grip che subisce fanno meno. La barra sta
// nell'editor, che mostra UN Pokémon alla volta — quindi da qui non si vede.
//
// Questo segno c'è solo quando c'è qualcosa da dire: a vita piena non compare.
// È la stessa regola della percentuale nella barra.
export function SegnoPS({ slot }) {
  const psMax = psMassimi(slot)
  if (!psMax) return null
  const ps = psCorrenti(slot, psMax)
  if (ps >= psMax) return null

  const pct = Math.round((ps / psMax) * 100)
  return (
    <span
      className="absolute top-0 left-0 px-0.5 rounded text-xs font-medium leading-tight bg-gray-900/80"
      style={{ color: colorePS(ps, psMax) }}
      title={`${ps} / ${psMax}`}
    >
      {pct}%
    </span>
  )
}

// `sommabile`: 't1'/'t2' se quella metà può diventare la seconda del cumulativo
// (stessa regola di `prossimaSelezione`), null altrimenti. `cumulativo`: c'è la seconda.
const DamageCell = memo(function DamageCell({ cella, attacker, defender, onSelect, ri, ci, dirPrima, dirSeconda, showKoOnly, isOnAxis, hasSelection, selDir, sommabile, cumulativo }) {
  const { t } = useTranslation()
  const dimCell = hasSelection && !isOnAxis
  if (!cella) {
    if (showKoOnly) return <td className="border-l border-b border-line"><div className="p-1 h-8 max-[721px]:h-18" /></td>
    return (
      <td className="p-1 text-center border-l border-b border-line text-gray-400 text-xs">—</td>
    )
  }

  const {
    migliore1: d1,
    migliore2: d2,
    immune1: firstImmuneT1,
    immune2: firstImmuneT2,
    primo,
  } = cella

  // ─── IL VERDETTO, CALCOLATO UNA VOLTA PER MEZZA CELLA ──────────────────
  //
  // Era `maxPct >= 100`, cioè «il tiro MIGLIORE uccide»: una mossa che fa
  // 40–105% e una che ne fa 100–120% avevano lo stesso colore. E adesso che i
  // punti salute esistono, il confronto con una percentuale del MASSIMO
  // risponde proprio alla domanda sbagliata.
  const koT1 = d1 ? verdettoKO(d1.result) : { stato: 'no', probabilita: 0 }
  const koT2 = d2 ? verdettoKO(d2.result) : { stato: 'no', probabilita: 0 }

  // «Solo KO»: solo i KO garantiti (`certo`, anche il tiro peggiore basta).
  const koFilterDimT1 = showKoOnly && koT1.stato !== 'certo'
  const koFilterDimT2 = showKoOnly && koT2.stato !== 'certo'
  // La cella resta (con le sue linee, come nel mockup), il contenuto no.
  if (koFilterDimT1 && koFilterDimT2) {
    return <td className="border-l border-b border-line"><div className="p-1 h-8 max-[721px]:h-18" /></td>
  }

  const goesFirstT1 = primo === 't1'
  const goesFirstT2 = primo === 't2'

  // Il colore del numero segue il KO quando c'è, e la percentuale quando non
  // c'è: il rosso vuol dire «uccide», non «fa tanto».
  const colorClass = (pct, ko) => {
    if (ko === 'certo') return 'text-red-400'
    if (ko === 'possibile') return 'text-amber-400'
    if (!pct) return 'text-teal-300'
    if (pct >= 50)  return 'text-orange-400'
    if (pct <= 25)  return 'text-green-400'
    return 'text-teal-300'
  }

  // Sfondo solo dove c'è un KO, certo (rosso) o possibile (ambra): il resto lo dice
  // il colore del numero.
  const bgClass = (ko) => {
    if (ko === 'certo') return 'bg-red-400/10'
    if (ko === 'possibile') return 'bg-amber-400/7'
    return ''
  }

  const isFirst  = dirPrima   !== null
  const isSecond = dirSeconda !== null

  const renderHalf = (d, immune, prefix, dir, dim = false, goesFirst = false, pokeName = '', ko = { stato: 'no', probabilita: 0 }, nascosta = false) => {
    const label = immune ? immuneLabel(immune.result, t) : null

    // Selezione come nel mockup: contorno bianco sulla metà, pieno la prima e
    // tratteggiato la seconda; la tinta del danno resta sotto.
    const halfSelected =
      dirPrima   === dir ? 'outline-2 outline-gray-100 -outline-offset-2' :
      dirSeconda === dir ? 'outline-2 outline-dashed outline-gray-100 -outline-offset-2' : ''

    // Fix 3: tooltip del fulmine con nome Pokémon + testo i18n
    const goesFirstTitle = pokeName
      ? `${pokeName} — ${t('ui.goes_first')}`
      : t('ui.goes_first')

    // Il «+» (o il tratteggio su telefono) solo dove il click somma davvero:
    // una metà attenuata non riceve il click, quindi non lo promette.
    // Dove c'è, la riga del nome gli lascia 16 px (`pr-4`): il nome si tronca prima del cerchio.
    const somma = sommabile === dir && !dim && !nascosta
    // ① e ② solo a cumulativo attivo: dicono quale cella è entrata per prima.
    const numero = dirSeconda === dir ? '2' : cumulativo && dirPrima === dir ? '1' : null
    // Il nome della mossa (o di quella a cui è immune): quando la container
    // query lo nasconde, o lo tronca, il `title` della metà lo fa leggere al mouse.
    const mossa = d?.move ?? immune?.move
    const nomeMossa = mossa && t(`moves.${mossa}`, { defaultValue: toTitleCase(mossa) })
    // ▶/◀ in una colonna da 12 px a sinistra, centrata sulle due righe; sotto i 760 px di matrice sparisce
    // (mockup: la direzione la dice la posizione, sopra T1 e sotto T2, e la legenda).
    const freccia = <span className="w-3 shrink-0 text-center text-xs text-gray-400 @max-[760px]:hidden">{prefix}</span>
    // Prende il posto del «+». Su telefono sta in alto a sinistra (il ⚡ è a destra); a 360 px la metà è larga 47 px e accanto al numero andava a capo.
    const badge = numero && (
      <span aria-hidden="true"
        className="absolute top-1 right-1 max-[721px]:top-0.5 max-[721px]:left-0.5 max-[721px]:right-auto max-[721px]:size-3.5 max-[721px]:leading-3.5 w-4 h-4 rounded-full bg-gray-100 text-gray-900 text-xs font-semibold leading-4 text-center">
        {numero}
      </span>
    )
    // Riga dei simboli: nome e ⚡.
    const rigaSimboli = (
      // Sotto i 1000 px non c'è il contrappeso: col «+» il nome gli lascia posto.
      <div className={`flex items-center justify-center gap-1 text-xs max-[721px]:hidden @max-[760px]:gap-px @max-[760px]:leading-3.5 ${somma || numero ? '@min-[840px]:@max-[1000px]:pr-3.5' : ''}`}>
        {nomeMossa && (
          <span data-mossa className="truncate min-w-0 text-gray-300 @max-[840px]:hidden">
            {nomeMossa}
          </span>
        )}
        {goesFirst && (
          <span className="shrink-0 text-amber-400" title={goesFirstTitle}><Fulmine /></span>
        )}
      </div>
    )

    return (
      <div
        onClick={() => { onSelect(ri, ci, dir) }}
        role="button"
        tabIndex={0}
        // Il verdetto non ha più testo in cella: al mouse lo dice il `title`.
        title={[nomeMossa, ko.stato !== 'no' && etichettaKO(t, ko)].filter(Boolean).join(' — ') || undefined}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(ri, ci, dir) } }}
        aria-label={d
          ? `${dir === 't1' ? attacker?.key : defender?.key} uses ${d.move}, ${d.result.minPct}–${d.result.maxPct}% damage`
            + (ko.stato !== 'no' ? `, ${etichettaKO(t, ko)}` : '')
          : `${dir === 't1' ? '▶' : '◀'} no move`}
        // La metà riempie la sua metà di cella (griglia a due righe uguali nel <td>):
        // tinta senza buchi e confine fra le due alla stessa altezza su tutta la riga.
        // Sotto i 760 px di matrice va su due righe da 14 px, numero sopra e simboli
        // sotto (`flex-col-reverse`): a 360 la riga della matrice scende verso i 61 px del mockup.
        className={`p-1 text-center cursor-pointer hover:bg-gray-700/40 transition-colors relative group min-w-0 min-h-10 flex items-center px-1 @max-[760px]:min-[721px]:min-h-0 max-[721px]:min-h-9 @max-[760px]:px-0 @max-[760px]:py-px ${
          dir === 't1' ? 'border-b border-line' : ''
        } ${bgClass(ko.stato)} ${halfSelected} ${
          // «Solo KO» nasconde la metà senza KO (mockup: visibility hidden); la
          // selezione attenua quella dell'altra direzione, che il click non prende.
          nascosta ? 'invisible' : dim ? 'opacity-40 pointer-events-none' : ''} ${
          somma ? 'max-[721px]:outline-1 max-[721px]:outline-dashed max-[721px]:outline-gray-400 max-[721px]:-outline-offset-1' : ''}`}
      >
        {freccia}
        {goesFirst && <span title={goesFirstTitle} className={`absolute top-0 right-0 ${TRIANGOLO}`} />}
        {/* Contenuto centrato; sotto i 760 px il numero va sopra e i simboli sotto. */}
        <div className={`flex-1 min-w-0 flex flex-col @max-[760px]:flex-col-reverse ${cumulativo ? 'max-[721px]:pt-[3px]' : ''}`}>
          {d ? (
            <>
              {/* La matrice non scorre più di lato: le colonne si dividono la
                  larghezza, e a 360 px restano ~46 px. Il nome si tronca con «…» e,
                  sotto i 840 px di matrice, sparisce: resta nel nome accessibile,
                  nel `title` e nel dettaglio. ⚡ resta sempre. */}
              {rigaSimboli}
              {/* `flex-wrap` è la rete: meglio a capo che tagliato. Il minimo
                  sparisce sotto i 560 px di matrice. */}
              <div className={`font-medium text-xs max-[721px]:text-sm flex flex-wrap items-baseline justify-center @max-[760px]:leading-3.5 ${colorClass(d.result.maxPct, ko.stato)}`}>
                <span data-minimo className="max-[721px]:hidden @max-[560px]:hidden">{d.result.minPct}–</span>
                {/* Da 100 in su, sul telefono: intero per difetto, così non inventa un KO. */}
                {d.result.maxPct >= 100 ? (
                  <>
                    <span data-massimo className="max-[721px]:hidden">{d.result.maxPct}%</span>
                    <span data-telefono className="min-[721px]:hidden">{Math.floor(d.result.maxPct)}%</span>
                  </>
                ) : <span>{d.result.maxPct}%</span>}
                {badge}
              </div>
            </>
          ) : label ? (
            <>
              {rigaSimboli}
              <div className={`text-xs font-medium wrap-break-word @max-[760px]:leading-3.5 ${label.cls} ${cumulativo ? 'max-[721px]:pt-3' : ''}`}>
                {label.text}{badge}
              </div>
            </>
          ) : (
            <div className="text-gray-400 text-xs">—{badge}</div>
          )}
        </div>
        {/* Contrappeso della freccia: centra il testo sulla cella e lascia posto al «+».
            Solo da 1000 px di matrice: a 802 mandava a capo «102.8–123.4%». */}
        <span aria-hidden="true" className="hidden w-3 shrink-0 @min-[1000px]:block" />
        {somma && (
          // Il cerchio si riempie al passaggio e al fuoco; su telefono lo
          // sostituisce il tratteggio della metà (non c'è passaggio col dito).
          <span aria-hidden="true"
            className="absolute top-1 right-1 w-4 h-4 rounded-full border border-line2 text-gray-100 text-xs leading-3.5 text-center
                       group-hover:bg-gray-100 group-hover:text-gray-950 group-focus-visible:bg-gray-100 group-focus-visible:text-gray-950 max-[721px]:hidden">
            +
          </span>
        )}
      </div>
    )
  }

  // `h-px` sul <td> e `h-full` sulla griglia: l'unico modo perché un figlio di
  // cella prenda l'altezza della RIGA (la decide la cella più alta). Le due
  // righe `1fr` dividono a metà: confine allineato fra le celle della riga.
  return (
    <td className={`h-px p-0 border-l border-b border-line relative transition-[filter] hover:brightness-125 ${dimCell && !isFirst && !isSecond ? 'opacity-40' : ''}`}>
      <div className="grid h-full grid-rows-2">
        {renderHalf(d1, firstImmuneT1, '▶', 't1', hasSelection && !dimCell && selDir === 't2', goesFirstT1, attacker?.key, koT1, koFilterDimT1)}
        {renderHalf(d2, firstImmuneT2, '◀', 't2', hasSelection && !dimCell && selDir === 't1', goesFirstT2, defender?.key, koT2, koFilterDimT2)}
      </div>
    </td>
  )
})

/**
 * La direzione selezionata per questa cella, o null.
 *
 * Serve a passare alla cella una stringa invece dell'oggetto `selectionState`,
 * che sarebbe una prop nuova a ogni render e vanificherebbe `memo`.
 */
function dirSelezionata(voce, ri, ci) {
  return voce && voce.ri === ri && voce.ci === ci ? voce.dir : null
}

// ── DamageTable ───────────────────────────────────────────────────────────────

export default function DamageTable({ onCellSelect, chiusure = 0, selezionaRef }) {
  // Il riferimento al contenitore che scorre, e i due bordi che ne derivano.
  const contenitore = useRef(null)
  const bordi = useBordiScorrimento(contenitore)
  const { t } = useTranslation()
  const showKoOnly = useCalcStore(s => s.showKoOnly)

  const team1 = useCalcStore(s => s.team1)
  const team2 = useCalcStore(s => s.team2)
  const level = useCalcStore(s => s.level)
  const vuota = !team1.some(s => s?.key) && !team2.some(s => s?.key)
  const campo = useFieldState()
  const setEditorFocus = useCalcStore(s => s.setEditorFocus)
  const chiediImport   = useCalcStore(s => s.chiediImport)
  const toggleShowKoOnly = useCalcStore(s => s.toggleShowKoOnly)

  const focusEditor = (team, index) => {
    setEditorFocus(team, index)
    setTimeout(() => {
      document.getElementById(`team-editor-${team}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 50)
  }

  // ─── IL CALCOLO STA QUI, UNA VOLTA SOLA ──────────────────────────────────
  // `costruisciMatrice` costruisce da sé i due orientamenti del campo (era
  // `field` e `fieldReversed`, scritti a mano; vedi lib/battleState.js) e
  // restituisce le 36 celle già risolte.
  //
  // Le dipendenze sono quattro, e sono tutte quelle da cui i numeri
  // dipendono: i due team, lo stato di campo e il livello. La selezione NON
  // ne fa parte, ed è il punto: cliccare una cella faceva rirendere
  // DamageTable e ricalcolare l'intera griglia — 576 chiamate al motore per
  // aprire un pannello che quei numeri se li porta già dietro. Ora quel click
  // costa zero chiamate.
  //
  // `campo` arriva già memoizzato da `useFieldState`, quindi il confronto per
  // identità funziona: senza quello, questo useMemo non salterebbe mai.
  const matrice = useMemo(
    () => costruisciMatrice(team1, team2, campo, level),
    [team1, team2, campo, level],
  )

  // La selezione nasce dall'indirizzo (`#c=…`), alla prima valutazione di
  // `matrice`. `?share=` è già nello store: lo legge `getInitialState` in modo
  // sincrono all'import (useCalcStore.js). Non passa da handleSelect, quindi
  // aprire un link non cambia mai il meteo.
  const [selectionState, setSelectionState] = useState(() =>
    selezioneDaIndirizzo(globalThis.window?.location?.hash, team1, team2, matrice)
      ?? { first: null, second: null })

  // Il dettaglio chiuso da fuori (Close, Esc, velo) deseleziona: App conta le chiusure.
  // Stato aggiustato durante il render, non in un effetto (regola di React).
  const [chiusureViste, setChiusureViste] = useState(chiusure)
  if (chiusure !== chiusureViste) {
    setChiusureViste(chiusure)
    setSelectionState({ first: null, second: null })
  }

  const setWeatherDirect = useCalcStore(s => s.setWeatherDirect)
  const setTerrainDirect = useCalcStore(s => s.setTerrainDirect)

  const handleSelect = useCallback((ri, ci, dir) => {
    const entry = creaVoce(ri, ci, dir, team1, team2, matrice)
    const auto = campoAutomatico(entry.atk?.ability, entry.def?.ability)
    if (auto.weather) setTimeout(() => setWeatherDirect(auto.weather), 0)
    if (auto.terrain) setTimeout(() => setTerrainDirect(auto.terrain), 0)

    let nextSel = null
    setSelectionState(prev => {
      const next = prossimaSelezione(prev, entry)
      nextSel = next.first ? (next.second ? [next.first, next.second] : [next.first]) : null
      return next
    })
    setTimeout(() => onCellSelect?.(nextSel), 0)
  }, [onCellSelect, setWeatherDirect, setTerrainDirect, team1, team2, matrice])
  useEffect(() => { if (selezionaRef) selezionaRef.current = handleSelect }, [selezionaRef, handleSelect])

  // L'indirizzo segue la selezione (senza selezione: niente hash).
  useEffect(() => { scriviIndirizzo(selectionState, window) }, [selectionState])

  // Al montaggio, se la selezione è nata da `#c=…`, la si passa ad App per il
  // dettaglio, con `v=1` (vista piena) letto prima che l'effetto qui sopra lo togliesse.
  const avvisato = useRef(false)
  useEffect(() => {
    if (avvisato.current) return
    avvisato.current = true
    const { first, second, vistaPiena } = selectionState
    if (first) onCellSelect?.(second ? [first, second] : [first], vistaPiena)
  }, [selectionState, onCellSelect])

  const sel      = selectionState.first
  const selRi    = sel ? sel.ri  : null
  const selCi    = sel ? sel.ci  : null
  const selDir   = sel ? sel.dir : null

  const getIsOnDefenderAxis = (ri, ci) => {
    if (!sel) return true
    return sel.dir === 't2' ? ri === sel.ri : ci === sel.ci
  }

  // Le metà che un click aggiungerebbe come seconda: la regola è quella del
  // click (`prossimaSelezione`), non una copia. Solo fra la prima e la seconda.
  const inAttesa = sel && !selectionState.second
  const sommabileIn = (ri, ci) =>
    inAttesa && prossimaSelezione({ first: sel, second: null }, { ri, ci, dir: sel.dir }).second ? sel.dir : null

  // ① va a chi colpisce per primo (come nel pannello): se è la seconda cliccata, si scambiano.
  const scelte = useCalcStore(s => s.mosseCumulativo)
  const coppia = (() => {
    const { first, second } = selectionState
    if (!second) return [first, second]
    const voci = [first, second].map(v => creaVoce(v.ri, v.ci, v.dir, team1, team2, matrice))
    const mosse = voci.map(v => {
      const cella = matrice[v.ri]?.[v.ci]
      const scelta = scelte[chiaveVoce(v)]
      return v.allMoves?.some(m => m.move === scelta) ? scelta : cella?.[v.dir === 't1' ? 'migliore1' : 'migliore2']?.move
    })
    return mosse.every(Boolean) && ordineCumulativo(voci, mosse, campo) === 1 ? [second, first] : [first, second]
  })()

  // Il suggerimento del cumulativo compare solo fra la prima e la seconda scelta.
  // Le due frasi seguono il segno: «+» col puntatore, tratteggio su telefono.
  const suggerimento = inAttesa && (
    <span className="text-gray-300">
      <span className="max-[721px]:hidden"><b className="font-semibold text-gray-100">+</b> {t('ui.cumulative_hint')}</span>
      <span className="min-[721px]:hidden">{t('ui.cumulative_hint_touch')}</span>
    </span>
  )

  // «Solo KO» filtra la matrice: sta nella sua legenda (S3), non nella barra dei modificatori.
  // `chip` condiviso (index.css), come i modificatori; 44 px sul telefono.
  const soloKo = (
    <button type="button" aria-pressed={showKoOnly} onClick={toggleShowKoOnly}
      className="chip min-h-7 max-[721px]:min-h-11">
      {t('ui.ko_only')}
    </button>
  )

  return (
    <div id="damage-table" className="mb-4">

      {/* ─── LA MATRICE DICHIARA DI SCORRERE ─────────────────────────────
          Difetto 3 delle foto: a 360 px si vedono tre colonne su sei e niente
          segnala che ce ne siano altre. La barra di scorrimento su telefono
          non c'è, e `justify-center` non aiuta.

          Due sfumature, una per lato, ACCESE SOLO QUANDO si può ancora
          scorrere in quella direzione — una sfumatura fissa direbbe «c'è
          dell'altro» anche in fondo, cioè mentirebbe proprio quando l'utente
          cerca conferma di aver visto tutto.

          Il wrapper `relative` sta FUORI dal contenitore che scorre: dentro,
          le sfumature scorrerebbero col contenuto invece di restare ai bordi.
          `pointer-events-none` perché non devono intercettare il dito, e
          `aria-hidden` perché non aggiungono informazione a chi non vede: per
          quello c'è già `role="grid"`.

          Dal rework S1 la tabella è `table-fixed` e non scorre più fra 360 e
          1920 px: le sfumature restano solo come rete sotto i 360. */}
      <div className="relative">
      {bordi.inizio && (
        <div aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-8 z-30 rounded-l-xl
                     bg-gradient-to-r from-gray-900 to-transparent" />
      )}
      {bordi.fine && (
        <div aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 z-30 rounded-r-xl
                     bg-gradient-to-l from-gray-900 to-transparent" />
      )}
      {vuota && (
        <div className="rounded-xl border border-gray-700/40 bg-gray-900/60 px-4 py-8 text-center">
          <h2 className="mb-1 text-sm font-medium text-gray-100">{t('ui.matrix_empty_title')}</h2>
          <p className="mb-4 text-xs text-gray-400">{t('ui.matrix_empty_body')}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => chiediImport('import1')}
              className="h-9 rounded-lg border border-brace/50 bg-brace/15 px-4 text-xs text-brace hover:bg-brace/25">
              {t('ui.matrix_empty_import_t1')}
            </button>
            <button type="button" onClick={() => chiediImport('import2')}
              className="h-9 rounded-lg border border-gray-600 bg-gray-700 px-4 text-xs text-gray-100 hover:bg-gray-600">
              {t('ui.matrix_empty_import_t2')}
            </button>
          </div>
        </div>
      )}
      {/* `@container`: la cella decide cosa mostrare dalla larghezza della
          matrice, non della finestra. Dal Task 4 di S4 la card (fondo, linea,
          raggio 12 del mockup A-v2) contiene anche la legenda in riga: la
          colonna laterale da 190 px non c'è più, e la matrice li guadagna. */}
      <div ref={contenitore} className={`@container overflow-x-auto rounded-xl border border-line bg-gray-900 ${vuota ? 'hidden' : ''}`}>
        {/* Legenda del mockup: Solo KO in testa, poi i segni e le fasce, 12 px t3.
            Chiave dei segni a sinistra, fasce di danno spinte a destra. */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2 text-xs text-gray-400 max-[721px]:px-3">
          {soloKo}
          <span>▶ {t('report.attacks')}</span>
          <span>◀ {t('report.attacked_by')}</span>
          <span className="inline-flex items-center gap-1"><span className="text-amber-400 max-[721px]:hidden"><Fulmine /></span><span aria-hidden="true" className={TRIANGOLO} /> {t('ui.moves_first')}</span>
          {suggerimento}
          {selectionState.second && (
            <span className="inline-flex items-center gap-1.5 text-gray-100">
              <IconaAzione d={PUNTINA} />{t('ui.cumulative_active')}
            </span>
          )}
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-2 min-[721px]:ml-auto">
            {FASCE_LEGENDA.map(([colore, testo]) => (
              <span key={testo} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`size-1.5 rounded-full ${colore}`} />{testo}
              </span>
            ))}
          </span>
        </div>
        {/* `table-fixed`: le larghezze vengono dalla prima riga, non dal
            contenuto. La colonna dei nomi è fissa, le sei si dividono il resto. */}
        <table className="w-full table-fixed border-separate border-spacing-0 text-xs" role="grid" aria-label={t("ui.damage_matrix")}>
          <thead>
            <tr>
              <th className="sticky left-0 top-0 z-20 bg-gray-900 px-0.5 py-2 min-[721px]:px-2 text-gray-300 font-normal text-center w-11 min-[721px]:w-24 border-b border-line">
                <span className="max-[721px]:hidden">T1 \ T2</span><span className="min-[721px]:hidden">T1\T2</span>
              </th>
              {team2.map((p, i) => (
                // Mockup: niente tinte di direzione; a selezione attiva le
                // intestazioni fuori dall'asse si attenuano (.4), le altre restano.
                <th key={i} className={`sticky top-0 z-10 h-12 min-[721px]:h-18 px-0 py-0.5 min-[721px]:p-2 text-center font-normal overflow-hidden bg-gray-900 border-l border-b border-line ${
                  selRi !== null && selCi !== i ? 'opacity-40' : ''}`}>
                  {p?.key ? (
                    <>
                      <div
                        className="relative mx-auto block size-10 min-[721px]:size-14 cursor-pointer rounded-lg hover:opacity-80 transition-opacity"
                        onClick={() => focusEditor('team2', i)}
                        title={t("ui.open_in_team_editor")}
                      >
                        <img
                          src={spriteUrl(p.key)}
                          alt={p.key}
                          className="block size-full object-contain"
                          onError={e => {
                            const fb = fallbackSpriteUrl(p.key)
                            if (fb && e.target.src !== fb) { e.target.src = fb } else { e.target.style.display = 'none' }
                          }}
                        />
                        {/* `itemIconUrl` restituisce null per gli strumenti senza indice
                            sprite: i primi sono arrivati in J (Booster Energy, Clear
                            Amulet, Adrenaline Orb). Senza questa guardia si
                            renderizzerebbe un <img> senza sorgente, che a seconda del
                            browser non emette nemmeno l'evento di errore da cui
                            dipende il `display: none` qui sotto. */}
                        {p.item && itemIconUrl(p.item) && (
                          <img
                            src={itemIconUrl(p.item)}
                            alt={p.item}
                            className="absolute bottom-0 right-0 size-4 min-[721px]:size-5 object-contain"
                            onError={e => { e.target.style.display = 'none' }}
                          />
                        )}
                        <SegnoPS slot={p} />
                      </div>
                      <div title={nomeCompleto(p.key)} className="max-[721px]:hidden text-gray-300 text-xs mt-1 leading-tight truncate max-w-full mx-auto">{formatPokeName(p.key)}</div>
                    </>
                  ) : (
                    <div className="text-gray-400 text-xs">T2·{i+1}</div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {team1.map((row, ri) => (
              <tr key={ri}>
                <td className={`sticky left-0 z-10 px-0 py-0.5 min-[721px]:px-1 min-[721px]:py-2 text-center border-b border-line h-12 min-[721px]:h-14 overflow-hidden bg-gray-900 ${
                  selRi !== null && selRi !== ri ? 'opacity-40' : ''}`}>
                  {row?.key ? (
                    <>
                      <div
                        className="relative mx-auto block size-10 min-[721px]:size-14 cursor-pointer rounded-lg hover:opacity-80 transition-opacity"
                        onClick={() => focusEditor('team1', ri)}
                        title={t("ui.open_in_team_editor")}
                      >
                        <img
                          src={spriteUrl(row.key)}
                          alt={row.key}
                          className="block size-full object-contain"
                          onError={e => {
                            const fb = fallbackSpriteUrl(row.key)
                            if (fb && e.target.src !== fb) { e.target.src = fb } else { e.target.style.display = 'none' }
                          }}
                        />
                        {/* `itemIconUrl` restituisce null per gli strumenti senza indice
                            sprite: i primi sono arrivati in J (Booster Energy, Clear
                            Amulet, Adrenaline Orb). Senza questa guardia si
                            renderizzerebbe un <img> senza sorgente, che a seconda del
                            browser non emette nemmeno l'evento di errore da cui
                            dipende il `display: none` qui sotto. */}
                        {row.item && itemIconUrl(row.item) && (
                          <img
                            src={itemIconUrl(row.item)}
                            alt={row.item}
                            className="absolute bottom-0 right-0 size-4 min-[721px]:size-5 object-contain"
                            onError={e => { e.target.style.display = 'none' }}
                          />
                        )}
                        <SegnoPS slot={row} />
                      </div>
                      <div title={nomeCompleto(row.key)} className="max-[721px]:hidden text-gray-300 text-xs mt-1 leading-tight truncate max-w-full mx-auto">{formatPokeName(row.key)}</div>
                    </>
                  ) : (
                    <div className="text-gray-400 text-xs">T1·{ri+1}</div>
                  )}
                </td>
                {team2.map((col, ci) => (
                  <DamageCell
                    key={ci}
                    cella={matrice[ri]?.[ci] ?? null}
                    attacker={row}
                    defender={col}
                    ri={ri}
                    ci={ci}
                    dirPrima={dirSelezionata(coppia[0], ri, ci)}
                    dirSeconda={dirSelezionata(coppia[1], ri, ci)}
                    onSelect={handleSelect}
                    showKoOnly={showKoOnly}
                    isOnAxis={getIsOnDefenderAxis(ri, ci)}
                    hasSelection={selRi !== null}
                    selDir={selDir}
                    sommabile={sommabileIn(ri, ci)}
                    cumulativo={Boolean(selectionState.second)}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  )
}