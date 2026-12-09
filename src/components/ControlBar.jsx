// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useState, lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import useCalcStore, { encodeTeamsToURL } from '../store/useCalcStore'
import useFieldState from '../hooks/useFieldState'
import { parseShowdownPaste, teamToShowdown, findMoveKey } from '../utils/showdownIO'
import pokemonData from '../data/pokemon.json'
import { PRESETS_BY_SLUG } from '../data/metaPresets'

// Si scaricano solo al clic, per tenere il bundle d'ingresso sotto la soglia (sessione E).
const TeamLibraryModal = lazy(() => import('./TeamLibraryModal.jsx'))
const ConfermaSvuota = lazy(() => import('./ConfermaSvuota.jsx'))


function normalizePokeName(raw) {
  return raw.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
}

/**
 * Cerca uno slug in pokemon.json a partire da un nome libero dell'utente.
 * Prova: slug esatto, poi con spazi→trattini, poi match parziale sul campo name.
 */
function findPokemonSlug(name) {
  const slug = normalizePokeName(name)
  if (pokemonData[slug]) return slug
  const spaced = slug.replace(/-/g, ' ')
  const found = Object.entries(pokemonData).find(([k, v]) =>
    v.name?.toLowerCase() === spaced || v.name?.toLowerCase() === slug || k === slug
  )
  return found ? found[0] : null
}

// ── Icons ──────────────────────────────────────────────────────────────────

const IconImport = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
)
const IconExport = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
  </svg>
)
const IconReset = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
)
const IconShare = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
  </svg>
)
const IconLibrary = () => (
  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
  </svg>
)

// ── ModBtn ─────────────────────────────────────────────────────────────────

/**
 * `nome` è il nome accessibile quando il testo visibile è una sigla.
 *
 * Sul telefono queste levette si chiamano «Alt», «Velo», «SL», «Rif», «CV»:
 * ci stanno, ma «CV» per Ventoincoda non lo indovina nessuno, e quelle stesse
 * due lettere erano anche il nome letto da uno screen reader. È la regola di P
 * — markup diverso sì, contenuto informativo no — e la stessa forma del
 * difetto trovato in X, dove le X che svuotano un campo si chiamavano «✕»:
 * un nome c'era, e non diceva niente.
 *
 * Il testo visibile resta la sigla, perché lo spazio è quello. Cambia il nome.
 */
function ModBtn({ label, nome, active, activeClass, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={nome && nome !== label ? nome : undefined}
      aria-pressed={active}
      className={`text-xs px-2 py-1 rounded border transition-colors ${
        active ? activeClass : 'text-gray-400 border-gray-600/40 hover:bg-gray-800/60'
      }`}
    >
      {label}
    </button>
  )
}

// ── ControlBar ─────────────────────────────────────────────────────────────

export default function ControlBar() {
  const { t } = useTranslation()
  const campo        = useFieldState()
  const helpingHand  = useCalcStore(s => s.helpingHand)
  const auroraVeil   = useCalcStore(s => s.auroraVeil)
  const lightScreen  = useCalcStore(s => s.lightScreen)
  const reflect      = useCalcStore(s => s.reflect)
  const crit         = useCalcStore(s => s.crit)
  const showKoOnly   = useCalcStore(s => s.showKoOnly)
  const tailwind     = useCalcStore(s => s.tailwind)
  const battery      = useCalcStore(s => s.battery)
  const powerSpot    = useCalcStore(s => s.powerSpot)
  const steelySpirit = useCalcStore(s => s.steelySpirit)
  const friendGuard  = useCalcStore(s => s.friendGuard)
  const flowerGift   = useCalcStore(s => s.flowerGift)
  const protect      = useCalcStore(s => s.protect)
  const team1        = useCalcStore(s => s.team1)
  const team2        = useCalcStore(s => s.team2)
  const toggleModifier   = useCalcStore(s => s.toggleModifier)
  const toggleShowKoOnly = useCalcStore(s => s.toggleShowKoOnly)
  const setTeam          = useCalcStore(s => s.setTeam)
  const richiestaImport  = useCalcStore(s => s.richiestaImport)

  // mode: null | 'import1' | 'import2' — controlla quale pannello import è aperto
  const [mode, setMode]             = useState(null)
  const [pasteText, setPasteText]   = useState('')
  const [warnings, setWarnings]     = useState([])
  const [feedback, setFeedback]     = useState('')
  const [showLibrary, setShowLibrary] = useState(false)
  const [daSvuotare, setDaSvuotare] = useState(null)

  // Tab dentro il pannello import: 'showdown' | 'names'
  const [importTab, setImportTab]   = useState('showdown')
  // Testo area "Solo nomi"
  const [namesText, setNamesText]   = useState('')
  // Risultati lookup per il tab nomi
  const [namesResults, setNamesResults] = useState([])

  const flash = (msg) => { setFeedback(msg); setTimeout(() => setFeedback(''), 2500) }

  // ── Import Showdown ──────────────────────────────────────────────────────
  function handleImport(targetTeam) {
    const { pokemon, warnings: w } = parseShowdownPaste(pasteText)
    setWarnings(w)
    if (pokemon.length === 0) return
    const slots = Array(6).fill(null).map((_, i) => pokemon[i] || null)
    setTeam(targetTeam, slots)
    flash(t('ui.team_imported', { count: pokemon.length, n: targetTeam === 'team1' ? 1 : 2 }))
    if (w.length === 0) setMode(null)
  }

  // ── Import da nomi ───────────────────────────────────────────────────────
  /**
   * Parsa il testo libero dell'utente in una lista di nomi, poi per ogni nome:
   * 1. Cerca lo slug in pokemon.json (findPokemonSlug)
   * 2. Se trovato e ha un preset → carica il primo preset disponibile
   * 3. Se trovato senza preset → slot con solo key (stat disponibili, sps a 0)
   * 4. Se non trovato → risultato ❌
   *
   * Nota: emptyPokemon non è esportato dallo store; costruiamo lo slot
   * manualmente con gli stessi campi di default usati nello store.
   */
  function buildEmptySlot(key) {
    return {
      key,
      moves: [null, null, null, null],
      sps: [0, 0, 0, 0, 0, 0],
      nature: null,
      ability: null,
      item: null,
      atkBoost: 0, defBoost: 0, spAtkBoost: 0, spDefBoost: 0, speBoost: 0,
      abilityFlags: {},
      lastRespectsKOs: 0,
    }
  }



  function handleImportNames(targetTeam) {
    // Separa per newline, virgola, slash
    const rawNames = namesText
      .split(/[\n,/]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .slice(0, 6)

    const results = []
    const slots = Array(6).fill(null)

    rawNames.forEach((name, i) => {
      const slug = findPokemonSlug(name)
      if (!slug) {
        results.push({ name, status: 'notfound', label: '' })
        return
      }

      const presets = PRESETS_BY_SLUG[slug]
      if (presets && presets.length > 0) {
        const p = presets[0]
        slots[i] = {
          ...buildEmptySlot(p.slug),
          nature: p.nature.toLowerCase(),
          item: p.item,
          ability: p.ability,
          sps: p.sps,
          moves: p.moves.map(findMoveKey),
        }
        results.push({ name, status: 'preset', label: p.label, total: presets.length })
      } else {
        slots[i] = buildEmptySlot(slug)
        results.push({ name, status: 'stat', label: slug })
      }
    })

    setNamesResults(results)
    setTeam(targetTeam, slots)
  }

  // ── Export / Reset / Share ───────────────────────────────────────────────
  function handleExport(targetTeam) {
    const team = targetTeam === 'team1' ? team1 : team2
    const paste = teamToShowdown(team)
    if (!paste) return
    navigator.clipboard.writeText(paste).then(() =>
      flash(t('ui.team_copied', { n: targetTeam === 'team1' ? 1 : 2 }))
    )
  }

  // Svuotare è distruttivo e non si annulla: se la squadra ha Pokémon si chiede
  // conferma nominando squadra e quanti se ne perdono; vuota, si svuota e basta.
  function richiediSvuota(targetTeam) {
    const n = (targetTeam === 'team1' ? team1 : team2).filter(s => s?.key).length
    if (n === 0) handleReset(targetTeam)
    else setDaSvuotare(targetTeam)
  }

  function handleReset(targetTeam) {
    setTeam(targetTeam, Array(6).fill(null))
    flash(t('ui.team_cleared', { n: targetTeam === 'team1' ? 1 : 2 }))
  }

  function handleShare() {
    // Il campo entra nel link dalla sessione C: senza, "questo attacco sotto
    // Trick Room con Reflect" arrivava all'altro come un attacco qualsiasi.
    const encoded = encodeTeamsToURL(team1, team2, campo)
    const url = window.location.origin + window.location.pathname + `?share=${encoded}`
    navigator.clipboard.writeText(url).then(() => flash(t('ui.link_copied')))
  }

  // La matrice vuota chiede di aprire Importa: si apre (senza richiudere) cambiando
  // lo stato durante il render, come React consiglia quando dipende da un valore dello store.
  const [tsImport, setTsImport] = useState(null)
  if (richiestaImport && richiestaImport.ts !== tsImport) {
    setTsImport(richiestaImport.ts)
    setMode(richiestaImport.mode)
    setWarnings([])
    setNamesResults([])
    setImportTab('showdown')
  }

  function openImport(newMode) {
    setMode(mode === newMode ? null : newMode)
    setWarnings([])
    setNamesResults([])
    setImportTab('showdown')
  }

  /* ─── LE CINQUE CASELLE DELL'ALLEATO ──────────────────────────────────────

     Non sono mosse ma ABILITÀ, e non di chi attacca o subisce: del compagno
     accanto. Nel riferimento infatti non hanno un nome, sono campi del terreno
     — `field.isBattery`, `field.isPowerSpot`, `field.isSteelySpirit`,
     `field.isFriendGuard`, `field.isFlowerGiftAtk`/`SpD`.

     Il nome per esteso viene da `abilities.*`, che è la fonte unica: è la
     stessa regola per cui le altre sei lo prendono da `moves.*` invece di
     tenerne una copia in `ui.*`. Le SIGLE stanno in `ui.*` perché servono solo
     qui e una forma breve non esiste altrove.

     ─── QUATTRO SU CINQUE OGGI NON HANNO UN ALLEATO LEGALE ─────────────────
     In M-B solo Amicoscudo può appartenere a un compagno vero (Vivillon,
     Maushold). Le altre quattro le portano Charjabug, Stonjourner, Cherrim e
     Perrserker, che nel dex di Champions non ci sono.
     Ci sono lo stesso, per decisione di Simone: il motore le calcola tutte e
     cinque — sono righe adiacenti del riferimento — e il giorno che il roster
     cresce funzionano senza toccare niente. `caselleAlleato.test.js` registra
     quali sono oggi irraggiungibili, così il confine è scritto e non scoperto. */
  const MODS_ALLEATO = [
    { label: t('ui.fgShort'), nome: t('abilities.friend-guard'),  mod: 'friendGuard',  active: 'bg-lime-400   text-gray-900' },
    { label: t('ui.btShort'), nome: t('abilities.battery'),       mod: 'battery',      active: 'bg-amber-400  text-gray-900' },
    { label: t('ui.psShort'), nome: t('abilities.power-spot'),    mod: 'powerSpot',    active: 'bg-orange-400 text-gray-900' },
    { label: t('ui.ssShort'), nome: t('abilities.steely-spirit'), mod: 'steelySpirit', active: 'bg-slate-300  text-gray-900' },
    { label: t('ui.fwShort'), nome: t('abilities.flower-gift'),   mod: 'flowerGift',   active: 'bg-rose-300   text-gray-900' },
  ]

  /* Protect non e' un'abilita' dell'alleato: e' una MOSSA del difensore, quindi
     sta con le altre cinque mosse della barra e prende il nome da `moves.*`.

     Sta qui pero' e non fra quelle perche' la sua semantica e' la loro rovescia:
     le altre potenziano chi le ha, questa riduce a un quarto il danno di chi
     riesce comunque a colpire — e solo per Unseen Fist e Piercing Drill.
     Contro tutti gli altri l'interruttore non cambia un numero, ed e' giusto
     cosi': il riferimento non ha nessun ramo che lo faccia. */
  const MOD_PROTECT = { label: t('ui.ptShort'), nome: t('moves.protect'), mod: 'protect', active: 'bg-violet-400 text-gray-900' }
  const MODS_ALLEATO_DESKTOP = MODS_ALLEATO.map(({ nome, mod, active }) => ({ label: nome, mod, active }))

  // Le sigle sono per lo spazio; il nome per esteso viene dalla STESSA fonte da
  // cui lo prende il desktop, così le due affordance non possono divergere.
  const MODS = [
    { label: t('ui.hhShort'),   nome: t('moves.helping hand'), mod: 'helpingHand', active: 'bg-green-400  text-gray-900' },
    { label: t('ui.veilShort'), nome: t('moves.aurora veil'),  mod: 'auroraVeil',  active: 'bg-blue-400   text-gray-900' },
    { label: t('ui.lsShort'),   nome: t('moves.light screen'), mod: 'lightScreen', active: 'bg-yellow-400 text-gray-900' },
    { label: t('ui.refShort'),  nome: t('moves.reflect'),      mod: 'reflect',     active: 'bg-pink-400   text-gray-900' },
    { label: t('ui.critShort'), nome: t('ui.crit'),            mod: 'crit',        active: 'bg-red-400    text-gray-900' },
    { label: t('ui.twShort'),   nome: t('moves.tailwind'),     mod: 'tailwind',    active: 'bg-cyan-400   text-gray-900' },
    ...MODS_ALLEATO,
    MOD_PROTECT,
  ]

  // Cinque di queste sei levette SONO mosse, quindi l'etichetta la prendono da
  // `moves.*`, che è la fonte unica dei nomi ed è già tradotta in ogni lingua.
  //
  // Prima ognuna aveva una copia propria dentro `ui.*`, e le copie erano
  // invecchiate: in italiano `ui.helpingHand` diceva ancora «Helping Hand»,
  // `ui.auroraVeil` «Aurora Veil», mentre `moves` diceva da sempre «Altruismo»
  // e «Velaurora». Una seconda copia della stessa verità è la forma di difetto
  // che questo repository ha già incontrato tre volte — il badge in F-3, la
  // conversione SP⇄EV in L — e si chiude togliendo la copia, non aggiornandola.
  //
  // `crit` resta in `ui`: è l'unica delle sei che non è una mossa.
  const MODS_DESKTOP = [
    { label: t('moves.helping hand'), mod: 'helpingHand', active: 'bg-green-400  text-gray-900' },
    { label: t('moves.aurora veil'),  mod: 'auroraVeil',  active: 'bg-blue-400   text-gray-900' },
    { label: t('moves.light screen'), mod: 'lightScreen', active: 'bg-yellow-400 text-gray-900' },
    { label: t('moves.reflect'),      mod: 'reflect',     active: 'bg-pink-400   text-gray-900' },
    { label: t('ui.crit'),            mod: 'crit',        active: 'bg-red-400    text-gray-900' },
    { label: t('moves.tailwind'),     mod: 'tailwind',    active: 'bg-cyan-400   text-gray-900' },
    ...MODS_ALLEATO_DESKTOP,
    { label: MOD_PROTECT.nome, mod: 'protect', active: MOD_PROTECT.active },
  ]

  const modVals = {
    helpingHand, auroraVeil, lightScreen, reflect, crit, tailwind,
    battery, powerSpot, steelySpirit, friendGuard, flowerGift, protect,
  }

  const btnBase   = 'flex items-center justify-center gap-1 text-xs px-2.5 py-1 rounded border transition-colors'
  const btnNormal = `${btnBase} bg-gray-700/60 hover:bg-gray-700 text-gray-300 border-gray-600/40`
  const btnActive = `${btnBase} bg-teal-800 border-teal-600 text-teal-200`
  const btnReset  = `${btnBase} bg-red-950/30 hover:bg-red-900/50 text-red-400 border-red-900/30`
  const btnLib    = `${btnBase} bg-gray-700/60 hover:bg-gray-700 text-amber-300 border-amber-700/40`

  // ── Pannello import espandibile ──────────────────────────────────────────
  const targetTeam = mode === 'import1' ? 'team1' : 'team2'

  return (
    <div className="mb-3">
      <div role="group" aria-label={t('aria.team_modifiers')} className="bg-gray-900 rounded-xl border border-gray-700/40 px-3 pt-2 pb-1.5 space-y-1.5">

        {/* ── DESKTOP ──────────────────────────────────────────────────────
            ─── DUE COLONNE, NON DUE FILE A SPECCHIO ───────────────────────

            Prima erano due righe: una con le levette e l'etichetta della
            squadra, una con Importa/Esporta/Cancella **senza nessuna
            etichetta**. A chi appartenesse un bottone lo diceva soltanto la
            posizione orizzontale.

            Misurato: sotto i 1280 px l'attribuzione si rompeva del tutto. A
            1100 le due etichette TEAM finivano su righe diverse (y=407 e 441)
            perché la fila andava a capo, mentre i due gruppi di azioni
            restavano affiancati sulla stessa riga (y=479 entrambi). «Team 2»
            in alto a sinistra e i suoi pulsanti a destra, sotto l'altra
            etichetta.

            E c'era una terza cosa, concettuale: in quella striscia convivevano
            due famiglie diverse. Le levette sono CONDIZIONI DI BATTAGLIA e
            cambiano i numeri della matrice; Importa/Esporta/Cancella sono
            GESTIONE DELLA SQUADRA. Stavano insieme solo per ragioni di spazio.

            Ora ogni squadra ha il suo riquadro con l'etichetta in testa:
            l'attribuzione è STRUTTURALE invece che posizionale, e regge anche
            quando le due colonne si impilano. Le azioni che valgono per
            entrambe stanno in una riga a parte.

            La forma è UNA e si ripete sulle due squadre con un `map`: due
            blocchi di markup gemelli sarebbero potuti divergere, ed è successo
            in questo stesso file — l'etichetta di Team 2 stava dopo i bottoni
            mentre quella di Team 1 stava prima. */}
        <div className="hidden sm:block space-y-2">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
            {[
              { lato: 't1', squadra: 'team1', nome: 'Team 1', modo: 'import1' },
              { lato: 't2', squadra: 'team2', nome: 'Team 2', modo: 'import2' },
            ].map(({ lato, squadra, nome, modo }) => (
              <div key={lato} role="group" aria-label={nome}
                   className="rounded-lg border border-gray-700/40 bg-gray-800/30 px-2.5 py-2 space-y-2">
                {/* L'etichetta fa da INTESTAZIONE del riquadro, centrata e su
                    una riga sua: in linea coi bottoni si leggeva come il primo
                    di essi, e quando la fila andava a capo finiva staccata dal
                    gruppo che nomina. Centrata dice «questo riquadro è di
                    Team n» invece di «il primo bottone si chiama Team n». */}
                <div className="text-xs text-gray-400 uppercase tracking-[0.15em] font-semibold text-center">{nome}</div>
                <div className="flex items-center justify-center gap-1 flex-wrap">
                  {MODS_DESKTOP.map(m => (
                    <ModBtn key={m.mod} label={m.label}
                      active={modVals[m.mod][lato]} activeClass={m.active}
                      onClick={() => toggleModifier(m.mod, lato)} />
                  ))}
                </div>
                <div className="h-px bg-gray-700/40" />
                {/* Il nome accessibile dice ANCHE la squadra: in pagina ci sono
                    quattro «Importa» — due qui e due negli editor sotto, a 127
                    px di distanza — e senza la squadra nel nome chi naviga per
                    controlli sente quattro volte la stessa parola. */}
                <div className="flex items-center justify-center gap-1 flex-wrap">
                  <button type="button" aria-label={`${t('ui.import')} — ${nome}`}
                    onClick={() => openImport(modo)}
                    className={mode === modo ? btnActive : btnNormal}>
                    <IconImport /><span>{t('ui.import')}</span>
                  </button>
                  <button type="button" aria-label={`${t('ui.export')} — ${nome}`}
                    onClick={() => handleExport(squadra)} className={btnNormal}>
                    <IconExport /><span>{t('ui.export')}</span>
                  </button>
                  <button type="button" aria-label={`${t('ui.clear')} — ${nome}`}
                    onClick={() => richiediSvuota(squadra)} className={btnReset}>
                    <IconReset /><span>{t('ui.clear')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Le azioni che NON appartengono a una squadra sola. Stare in una
              riga propria è quello che le distingue: prima erano in mezzo alle
              altre, separate solo dall'essere centrate. */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <ModBtn label={t('ui.ko_only')} active={showKoOnly}
              activeClass="bg-red-500 text-white" onClick={toggleShowKoOnly} />
            <button type="button" onClick={() => setShowLibrary(true)} className={btnLib}>
              <IconLibrary /><span>{t('ui.team_library')}</span>
            </button>
            <button type="button" onClick={handleShare} className={btnNormal}>
              <IconShare /><span>{t('ui.share')}</span>
            </button>
            {feedback && <span className="text-xs text-green-400">{feedback}</span>}
          </div>
        </div>

        {/* ── MOBILE ── */}
        <div className="sm:hidden space-y-2.5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-gray-400 uppercase tracking-[0.15em] font-semibold">Team 1</span>
              {/* aria-label sui bottoni icona di questo ramo `sm:hidden`.
                  Il gemello desktop (righe ~518-549) rende le stesse azioni
                  con <IconImport /><span>{t('ui.import')}</span>: lì il testo
                  è già il nome accessibile, qui l'icona è sola. Si leggono le
                  STESSE chiavi — la copia mobile non deve dire cose diverse
                  dalla copia desktop, e non deve avere stringhe proprie. */}
              <div className="flex gap-1">
                <button type="button" aria-label={t('ui.import')}
                  onClick={() => openImport('import1')}
                  className={`${mode === 'import1' ? 'text-teal-300 border-teal-600 bg-teal-900/40' : 'text-gray-400 border-gray-600 bg-gray-700/40'} text-xs px-3 py-2.5 rounded border`}>
                  <IconImport />
                </button>
                <button type="button" aria-label={t('ui.export')} onClick={() => handleExport('team1')}
                  className="text-xs px-3 py-2.5 rounded border text-gray-400 border-gray-600 bg-gray-700/40">
                  <IconExport />
                </button>
                <button type="button" aria-label={t('ui.clear')} onClick={() => richiediSvuota('team1')}
                  className="text-xs px-3 py-2.5 rounded border text-red-400 border-red-900/40 bg-red-950/20">
                  <IconReset />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {MODS.map(m => (
                <ModBtn key={m.mod} label={m.label} nome={m.nome}
                  active={modVals[m.mod].t1} activeClass={m.active}
                  onClick={() => toggleModifier(m.mod, 't1')} />
              ))}
            </div>
          </div>

          <div className="h-px bg-gray-700/60" />

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-gray-400 uppercase tracking-[0.15em] font-semibold">Team 2</span>
              <div className="flex gap-1">
                <button type="button" aria-label={t('ui.import')}
                  onClick={() => openImport('import2')}
                  className={`${mode === 'import2' ? 'text-teal-300 border-teal-600 bg-teal-900/40' : 'text-gray-400 border-gray-600 bg-gray-700/40'} text-xs px-3 py-2.5 rounded border`}>
                  <IconImport />
                </button>
                <button type="button" aria-label={t('ui.export')} onClick={() => handleExport('team2')}
                  className="text-xs px-3 py-2.5 rounded border text-gray-400 border-gray-600 bg-gray-700/40">
                  <IconExport />
                </button>
                <button type="button" aria-label={t('ui.clear')} onClick={() => richiediSvuota('team2')}
                  className="text-xs px-3 py-2.5 rounded border text-red-400 border-red-900/40 bg-red-950/20">
                  <IconReset />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {MODS.map(m => (
                <ModBtn key={m.mod} label={m.label} nome={m.nome}
                  active={modVals[m.mod].t2} activeClass={m.active}
                  onClick={() => toggleModifier(m.mod, 't2')} />
              ))}
            </div>
          </div>

          <div className="h-px bg-gray-700/60" />

          <div className="flex items-center justify-between gap-2">
            <ModBtn label={t('ui.ko_only')} active={showKoOnly}
              activeClass="bg-red-500 text-white" onClick={toggleShowKoOnly} />
            <div className="flex items-center gap-2">
              {feedback && <span className="text-xs text-green-400">{feedback}</span>}
              <button type="button" aria-label={t('ui.team_library')} onClick={() => setShowLibrary(true)}
                className="flex items-center gap-1 text-xs px-2.5 py-1 rounded border bg-gray-700/60 text-amber-300 border-amber-700/40">
                <IconLibrary />
              </button>
              <button type="button" onClick={handleShare}
                className="flex items-center gap-1 text-xs px-2.5 py-1 rounded border bg-gray-700/60 text-gray-300 border-gray-600/40">
                <IconShare /><span>{t('ui.share')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Pannello import espandibile ── */}
      {(mode === 'import1' || mode === 'import2') && (
        <div className="mt-2 p-3 bg-gray-900 rounded-xl border border-gray-700/40">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs text-gray-400 uppercase tracking-[0.15em] font-semibold">
              {t('ui.import_panel_title', { n: mode === 'import1' ? 1 : 2 })}
            </span>
            <button onClick={() => setMode(null)} className="text-xs text-gray-400 hover:text-gray-300">✕</button>
          </div>

          {/* Tab Showdown / Solo nomi */}
          <div className="flex gap-1 mb-2">
            {['showdown', 'names'].map(tab => (
              <button
                key={tab}
                onClick={() => { setImportTab(tab); setNamesResults([]) }}
                className={`text-xs px-3 py-1 rounded border transition-colors ${
                  importTab === tab
                    ? 'bg-teal-800 border-teal-600 text-teal-200'
                    : 'text-gray-400 border-gray-700 hover:bg-gray-800'
                }`}
              >
                {tab === 'showdown' ? t('ui.import_tab_showdown') : t('ui.import_tab_names')}
              </button>
            ))}
          </div>

          {/* ── Tab: Showdown paste ── */}
          {importTab === 'showdown' && (
            <>
              <label htmlFor="incolla-showdown" className="mb-1 block text-xs text-gray-400">{t('ui.import_label_paste')}</label>
              <textarea
                id="incolla-showdown"
                autoFocus
                className="w-full h-52 bg-gray-800 text-gray-200 text-xs font-mono p-2 rounded border border-gray-700 resize-y focus:border-teal-500"
                placeholder={t('ui.import_paste')}
                value={pasteText}
                onChange={e => setPasteText(e.target.value)}
              />
              <div className="flex gap-2 mt-2 items-center flex-wrap">
                <button
                  onClick={() => handleImport(targetTeam)}
                  className="text-xs px-3 py-1 rounded bg-teal-700 hover:bg-teal-600 text-white"
                >
                  ✔ {t('ui.import')}
                </button>
                <button
                  onClick={() => setMode(null)}
                  className="text-xs px-2 py-1 rounded bg-gray-700 hover:bg-gray-600 text-gray-300"
                >
                  {t('ui.cancel')}
                </button>
                {warnings.map((w, i) => (
                  <span key={i} className="text-xs text-yellow-400">⚠ {w}</span>
                ))}
              </div>
            </>
          )}

          {/* ── Tab: Solo nomi ── */}
          {importTab === 'names' && (
            <>
              <label htmlFor="incolla-nomi" className="mb-1 block text-xs text-gray-400">{t('ui.import_label_names')}</label>
              <textarea
                id="incolla-nomi"
                autoFocus
                className="w-full h-36 bg-gray-800 text-gray-200 text-xs font-mono p-2 rounded border border-gray-700 resize-y focus:border-teal-500"
                placeholder={t('ui.import_names_placeholder')}
                value={namesText}
                onChange={e => { setNamesText(e.target.value); setNamesResults([]) }}
              />
              <div className="flex gap-2 mt-2 items-center flex-wrap">
                <button
                  onClick={() => handleImportNames(targetTeam)}
                  className="text-xs px-3 py-1 rounded bg-teal-700 hover:bg-teal-600 text-white"
                >
                  {t('ui.import_names_do')}
                </button>
                <button
                  onClick={() => setMode(null)}
                  className="text-xs px-2 py-1 rounded bg-gray-700 hover:bg-gray-600 text-gray-300"
                >
                  {t('ui.cancel')}
                </button>
              </div>

              {/* Riepilogo risultati lookup */}
              {namesResults.length > 0 && (
                <div className="mt-3 space-y-1">
                  {namesResults.map((r, i) => {
                    const icon =
                      r.status === 'preset'   ? '✅' :
                      r.status === 'stat'     ? '⚠️' : '❌'
                    const desc =
                      r.status === 'preset'   ? `${r.label} — ${t('ui.import_names_result_preset')}${r.total > 1 ? ` (1 ${t('ui.import_names_of')} ${r.total})` : ''}` :
                      r.status === 'stat'     ? `${r.label} — ${t('ui.import_names_result_stat')}` :
                                                t('ui.import_names_result_notfound')
                    return (
                      <div key={i} className="text-xs font-mono text-gray-300">
                        {icon} <span className="text-gray-400">{r.name}</span>{' '}
                        <span className={
                          r.status === 'preset' ? 'text-green-400' :
                          r.status === 'stat'   ? 'text-yellow-400' : 'text-red-400'
                        }>{desc}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {daSvuotare && (
        <Suspense fallback={null}>
          <ConfermaSvuota
            num={daSvuotare === 'team1' ? 1 : 2}
            quanti={(daSvuotare === 'team1' ? team1 : team2).filter(x => x?.key).length}
            onAnnulla={() => setDaSvuotare(null)}
            onConferma={() => { handleReset(daSvuotare); setDaSvuotare(null) }}
          />
        </Suspense>
      )}

      {/* ── Modal Team Library ── */}
      {showLibrary && (
        <Suspense fallback={null}>
          <TeamLibraryModal
            onClose={() => setShowLibrary(false)}
            team1={team1}
            team2={team2}
            setTeam={setTeam}
          />
        </Suspense>
      )}
    </div>
  )
}