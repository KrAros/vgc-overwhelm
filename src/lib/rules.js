// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { TYPES } from '../data/typeChart.js'
import { pokeRound } from './modifiers.js'
import { ABILITY_EFFECTS, normalizeAbilityKey } from '../data/abilityEffects.js'

/**
 * src/lib/rules.js
 *
 * Le regole del gioco, in un posto solo.
 *
 * ─── PERCHÉ ESISTE ─────────────────────────────────────────────────────────
 * Prima della sessione C questi numeri erano sparsi in almeno cinque file, a
 * volte come costante con un nome, più spesso come numero magico dentro
 * un'espressione. Alcuni esempi reali:
 *
 *   calcEngine.js       MAX_SP_PER_STAT = 32, MAX_SP_TOTAL = 66, IV = 31
 *   utils/statCalc.js   Math.min(sp ?? 0, 32) * 8   ← gli stessi numeri, muti
 *   calcEngine.js       BOOST_NUM / BOOST_DEN
 *   utils/speedOrder.js BOOST_NUM / BOOST_DEN       ← seconda copia
 *   editor/StatRow.jsx  BOOST_NUM / BOOST_DEN       ← terza copia
 *   lib/damage.js       MAX_HITS = 9
 *
 * Pokémon Champions è un gioco vivo: prima o poi cambierà uno di questi
 * valori. Con le copie sparse lo cambieresti in un posto e ne dimenticheresti
 * altri due, e il bug che ne esce è di quelli silenziosi — numeri leggermente
 * sbagliati, nessun errore in console.
 *
 * ─── COSA NON VA QUI ───────────────────────────────────────────────────────
 * Solo costanti e funzioni pure che dipendono unicamente da esse. Niente
 * import da `data/`, niente stato, niente React. Se una cosa ha bisogno del
 * Pokédex, sta in `lib/stats.js`; se ha bisogno del campo di battaglia, sta
 * in `lib/battleState.js`.
 */

// ─── Livello e IV ────────────────────────────────────────────────────────────

/** Champions gioca a livello fisso. Non è un default modificabile: è la regola. */
// ─── Abilità «-ate» ───────────────────────────────────────────────────────────

/**
 * Le abilità che trasformano le mosse di tipo Normale in un altro tipo e ne
 * aumentano la potenza del 20%.
 *
 * ─── PERCHÉ ERA IN DUE COPIE, E PERCHÉ STA QUI ────────────────────────────
 *
 * Fino alla sessione Q la corrispondenza esisteva due volte, in due
 * rappresentazioni diverse:
 *
 *   calcEngine.js       quattro `if` con le costanti TYPES.*
 *   SearchSelects.jsx   un ATE_MAP con gli indici numerici, per il badge del
 *                       tipo mossa nell'editor
 *
 * Le due concordavano — verificato prima di unificarle: 17 Fairy, 9 Flying,
 * 5 Ice, 14 Dragon — quindi non c'era un difetto vivo. Ma niente lo
 * garantiva, e la sessione Q stava per aggiungerne una terza per decidere il
 * colore del riquadro dell'abilità.
 *
 * ─── E PERCHÉ QUI E NON IN `data/typeChart.js` ────────────────────────────
 *
 * Prima l'avevo messa lì, dove vive `TYPES`: entrambi i consumatori già
 * importavano da quel file, quindi non nasceva nessuna dipendenza nuova.
 *
 * Sbagliato, e l'ha detto un test rosso. `gen-inventario-motore.mjs` — la
 * seconda fonte nata in F-3, quella che impedisce al badge «non calcolata» di
 * mentire — scandaglia `['src/calcEngine.js', 'src/lib', 'src/utils']`.
 * `src/data/` NON è nella superficie. Spostando la tabella lì avevo portato
 * quattro abilità fuori dal raggio della rete: l'inventario avrebbe smesso di
 * vedere che il motore ci ramifica sopra, ed è esattamente il difetto di F-3
 * che tornava.
 *
 * Avevo barattato la visibilità di una rete di sicurezza per un'estetica del
 * grafo dei moduli. Il costo vero — un import in più — è onesto: la regola
 * dipende davvero dagli id dei tipi.
 *
 * Le chiavi sono normalizzate col trattino, come `normalizeAbilityKey`.
 */
/**
 * Il tipo che Palla Clima assume sotto ogni meteo.
 *
 * ─── ANCHE QUESTA ERA IN DUE COPIE, E NON COINCIDEVANO ────────────────────
 *
 * `calcEngine.js` la scriveva con le costanti TYPES.* e sei chiavi;
 * `SearchSelects.jsx`, per il badge del tipo mossa, con gli indici numerici e
 * OTTO — le stesse sei più `sandstorm` e `hail`.
 *
 * Le due chiavi in più non erano un difetto vivo: `normalizzaMeteo` traduce
 * `sandstorm → sand` e `hail → snow` in ingresso, e il motore normalizza prima
 * di leggere la tabella (`calcEngine.js:141`). Erano una terza espressione
 * della stessa normalizzazione, scritta a mano dentro un componente.
 *
 * Non un bug, ma il modo in cui i bug nascono: due tabelle che oggi dicono la
 * stessa cosa con chiavi diverse, e nessuno che garantisca che continuino.
 *
 * Le chiavi sono i meteo CANONICI. Chi legge da uno stato non normalizzato
 * deve passare da `normalizzaMeteo` prima, come fa il motore.
 */
export const TIPO_PALLA_CLIMA = Object.freeze({
  rain:             TYPES.WATER,
  'heavy rain':     TYPES.WATER,
  sun:              TYPES.FIRE,
  'harsh sunshine': TYPES.FIRE,
  sand:             TYPES.ROCK,
  snow:             TYPES.ICE,
})

/**
 * Il tipo che Palla Clima assume col meteo dato, oppure `null` se la mossa non
 * è Palla Clima o se non c'è meteo.
 *
 * Esiste perché la stessa domanda serviva in tre posti — il motore, il badge
 * del tipo mossa nell'editor, e da Q/3b il riquadro delle abilità «-ate», che
 * deve sapere se il moveset contiene ancora una mossa Normale. Scriverla tre
 * volte era il modo garantito di farle divergere.
 *
 * Restituisce `null` invece del tipo base di proposito: il motore distingue
 * «Palla Clima senza meteo» da «Palla Clima con meteo» anche per la potenza
 * (50 contro 100), e quel `null` è parte del risultato che espone.
 */
export function tipoPallaClima(nomeMossa, meteo, abilita) {
  if (nomeMossa !== 'weather ball') return null
  // Megasole la porta a Fuoco qualunque sia il meteo (`damage_MASTER.js:729`).
  if (ABILITY_EFFECTS[normalizeAbilityKey(abilita)]?.megaSol) return TYPES.FIRE
  const canonico = normalizzaMeteo(meteo)
  return canonico ? TIPO_PALLA_CLIMA[canonico] ?? null : null
}

export const ABILITA_ATE = Object.freeze({
  'pixilate':    TYPES.FAIRY,
  'aerilate':    TYPES.FLYING,
  'refrigerate': TYPES.ICE,
  'dragonize':   TYPES.DRAGON,
  // Galvanize e' il quinto ramo dello STESSO `switch` (`damage_MASTER.js:1081`).
  // Normalize invece NON sta qui: e' l'`else if` successivo, e riscrive
  // qualunque tipo invece del solo Normale — la tabella non saprebbe dirlo.
  'galvanize':   TYPES.ELECTRIC,
})

/**
 * Il tipo della mossa dopo l'abilità di chi la usa. La usano il motore e la
 * riga della mossa nell'editor: una regola sola, così non divergono.
 * `ate` dice se spetta anche il ×1,2 (Liquid Voice no).
 */
export function tipoDaAbilita(abilita, mossa, tipo, sonora) {
  const invariato = { tipo, ate: false }
  if (MOSSE_CON_TIPO_PROPRIO.has(mossa)) return invariato
  const effetto = ABILITY_EFFECTS[abilita]
  if (effetto?.liquidVoice && sonora) return { tipo: TYPES.WATER, ate: false }
  if (effetto?.normalize) return { tipo: TYPES.NORMAL, ate: true }
  if (tipo === TYPES.NORMAL && ABILITA_ATE[abilita] !== undefined) return { tipo: ABILITA_ATE[abilita], ate: true }
  return invariato
}

/**
 * ─── IL TIPO DEL POKEMON RISCRITTO DAL CAMPO ────────────────────────────────
 *
 * Forecast segue il METEO (`checkForecast`, `damage_MASTER.js:415`), Mimicry
 * il TERRENO (`checkMimicry`, `:429`). Tutt'e due sostituiscono il primo tipo
 * e AZZERANO il secondo: chi le porta diventa monotipo.
 *
 * Forecast ha una condizione in piu': `pokemon.name === "Castform"`. Nel
 * riferimento e' scritta, e Castform e' l'unica specie che la porta anche da
 * noi — ma la condizione si trascrive, non si deduce dai dati.
 *
 * Senza meteo Forecast mette Normale, cioe' il tipo che Castform ha gia': e'
 * l'unico dei quattro rami che non cambia niente, e non e' un caso da saltare
 * — azzera comunque il secondo tipo, che per Castform e' gia' vuoto.
 *
 * Mimicry invece non fa NIENTE senza terreno (`terrain !== ""`), e il suo
 * ultimo ramo e' un `else` senza condizione: qualunque terreno che non sia
 * Elettrico, Erboso o Nebbioso diventa Psico. Con quattro terreni possibili
 * quel ramo vale solo per lo Psichico, ma e' scritto come `else` e cosi' resta.
 */
export const TIPO_FORECAST = Object.freeze({
  sun: TYPES.FIRE,
  'harsh sunshine': TYPES.FIRE,
  rain: TYPES.WATER,
  'heavy rain': TYPES.WATER,
  snow: TYPES.ICE,
})

export const TIPO_MIMICRY = Object.freeze({
  electric: TYPES.ELECTRIC,
  grassy: TYPES.GRASS,
  misty: TYPES.FAIRY,
  psychic: TYPES.PSYCHIC,
})

/**
 * Il tipo effettivo di un Pokemon, dopo Forecast e Mimicry.
 *
 * @param {number[]} tipiBase
 * @param {object|null} effettoAbilita
 * @param {string} specie
 * @param {string|null} meteo   gia' normalizzato
 * @param {string|null} terreno
 * @returns {number[]}
 */
export function tipiEffettivi(tipiBase, effettoAbilita, specie, meteo, terreno) {
  if (effettoAbilita?.forecast && specie === 'castform') {
    return [TIPO_FORECAST[meteo] ?? TYPES.NORMAL]
  }
  if (effettoAbilita?.mimicry && terreno) {
    // L'ultimo ramo del riferimento e' un `else` senza condizione: tutto cio'
    // che non e' Elettrico, Erboso o Nebbioso diventa Psico.
    return [TIPO_MIMICRY[terreno] ?? TYPES.PSYCHIC]
  }
  return tipiBase
}

export const LEVEL = 50

/** Gli IV sono fissi a 31 in Champions — non esiste la variabilità classica. */
export const IV = 31

// ─── Sistema SP ──────────────────────────────────────────────────────────────

/** 1 SP vale 8 EV nella formula classica. */
export const EV_PER_SP = 8

/** Tetto per singola statistica. */
export const MAX_SP_PER_STAT = 32

/** Tetto complessivo sui sei valori. */
export const MAX_SP_TOTAL = 66

/**
 * Converte SP in EV, applicando il tetto per statistica.
 * Il clamp sta qui e non nel chiamante: così un valore fuori range salvato in
 * localStorage o arrivato da un link condiviso non può gonfiare una statistica.
 *
 * @param {number} sp
 * @returns {number} EV equivalenti
 */
export function spToEv(sp) {
  return Math.min(sp ?? 0, MAX_SP_PER_STAT) * EV_PER_SP
}

/**
 * Somma degli SP di uno spread.
 * @param {number[]} sps — sei valori, ordine [HP, Atk, Def, SpA, SpD, Spe]
 * @returns {number}
 */
export function totalSPs(sps = []) {
  return sps.reduce((a, b) => a + (b || 0), 0)
}

/**
 * Uno spread è legale se non sfora né il tetto totale né quello per statistica.
 * @param {number[]} sps
 * @returns {boolean}
 */
export function areSPsLegal(sps = []) {
  if (totalSPs(sps) > MAX_SP_TOTAL) return false
  return sps.every(v => (v || 0) >= 0 && (v || 0) <= MAX_SP_PER_STAT)
}

// ─── Indici delle statistiche ────────────────────────────────────────────────
// L'ordine è quello dei dati grezzi di Showdown, usato da pokemon.json e da
// tutti gli array `sps` dello store.

export const STAT_HP  = 0
export const STAT_ATT = 1
export const STAT_DEF = 2
export const STAT_SPA = 3
export const STAT_SPD = 4
export const STAT_SPE = 5

/** Etichette brevi, nello stesso ordine degli indici. Usate dall'editor. */
export const STAT_NAMES = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe']

// ─── Tabella dei boost ───────────────────────────────────────────────────────
/**
 * I boost (da −6 a +6) si applicano come frazione, non come decimale: il gioco
 * fa una divisione intera, e usare 0.66 al posto di 2/3 sposta l'ultima unità
 * di danno in una percentuale non trascurabile di casi.
 *
 * L'indice è `6 + boost`, quindi la posizione 6 è il valore neutro.
 *
 * ─── NOTA SULL'UNIFICAZIONE ────────────────────────────────────────────────
 * Le tre copie che questo file sostituisce non erano identiche: `calcEngine` e
 * `StatRow` avevano 1/1 in posizione neutra, `speedOrder` aveva 2/2. Danno
 * entrambe 1, quindi l'unificazione è sicura al bit — ma il fatto che fossero
 * diverse e per caso equivalenti è esattamente il motivo per cui adesso ce
 * n'è una sola.
 */
export const BOOST_NUM = [2, 2, 2, 2, 2, 2, 1, 3, 4, 5, 6, 7, 8]
export const BOOST_DEN = [8, 7, 6, 5, 4, 3, 1, 2, 2, 2, 2, 2, 2]

/**
 * Applica un boost a una statistica già calcolata.
 *
 * @param {number} stat  — statistica finale, prima del boost
 * @param {number} boost — da −6 a +6
 * @returns {number}
 */
export function applyBoost(stat, boost) {
  if (!boost) return stat
  const i = 6 + Math.min(6, Math.max(-6, boost))
  return Math.floor(stat * BOOST_NUM[i] / BOOST_DEN[i])
}

// ─── Formato di gioco ────────────────────────────────────────────────────────

/**
 * The Sixth Ember calcola solo lotte in doppio. Non è un'impostazione: è
 * l'identità del prodotto, e questa costante esiste perché la formula del
 * danno ha un punto in cui il formato cambia il risultato (vedi SCREEN_MOD).
 *
 * Non c'è nessun selettore singoli/doppi nell'interfaccia e non deve
 * essercene uno: il valore sta qui perché l'harness della sessione H possa
 * forzarlo per generare confronti in entrambe le modalità.
 *
 * ─── DA NON CONFONDERE CON `doubleTarget` ──────────────────────────────────
 * `field.doubleTarget` dice quanti *bersagli vivi* ha davanti l'attaccante, e
 * governa solo la penalità del 25% sulle mosse ad area. Sono due cose
 * diverse: in doppio con un nemico solo rimasto la penalità cade, ma lo
 * schermo resta ridotto di un terzo. Legare i due valori introdurrebbe un
 * errore nuovo.
 */
export const FORMAT = 'doubles'

// ─── Schermi ─────────────────────────────────────────────────────────────────
/**
 * Reflect, Light Screen e Aurora Veil riducono il danno di una frazione che
 * dipende dal formato:
 *
 *   singoli   2048/4096 = ×0.5      il danno viene dimezzato
 *   doppi     2732/4096 ≈ ×0.667    il danno cala di circa un terzo
 *
 * ─── PERCHÉ CONTA ──────────────────────────────────────────────────────────
 * Fino alla sessione G il motore usava 2048 — il valore dei singoli — in
 * un'app che fa solo doppi. Sbagliava sempre nella direzione peggiore:
 * sottostimava il danno che stai per subire. Diceva che resisti, e morivi.
 * Sul caso di verifica (Garchomp High Horsepower dietro Reflect) la
 * differenza era fra "5HKO garantito" e "può morire in 3".
 *
 * In terza e quarta generazione la riduzione dipendeva davvero da quanti
 * Pokémon c'erano in campo. Game Freak l'ha tolto in quinta. Champions è
 * nona: 2732 sempre, dal primo turno all'ultimo, con due Pokémon o con uno.
 *
 * Fonte: NCP, `script_res/damage_MASTER.js`, funzione `calcFinalMods`:
 *   finalMods.push(field.format !== "Singles" ? 0xAAC : 0x800)
 * dove 0xAAC = 2732 e 0x800 = 2048.
 */
export const SCREEN_MOD_DOUBLES = 2732
export const SCREEN_MOD_SINGLES = 2048

/** Il valore effettivamente in uso, derivato da FORMAT. */
export const SCREEN_MOD = FORMAT === 'singles' ? SCREEN_MOD_SINGLES : SCREEN_MOD_DOUBLES

/**
 * Le mosse che attraversano gli schermi come se non ci fossero.
 *
 * Le chiavi sono quelle di `moves.json` (minuscolo, spazi). Sono qui e non
 * nei dati delle mosse per una ragione pratica: `moves.json` non ha ancora un
 * insieme di flag (`sound`, `punch`, `bullet`… — §1.11 dell'analisi), e
 * aggiungere un campo a tre voci su 809 avrebbe significato far passare un
 * file da 126 KB attraverso una modifica manuale per tre chiavi.
 *
 * Quando i dati delle mosse verranno arricchiti, questa lista va spostata lì
 * come `ignoresScreens: true` e questa costante cancellata.
 *
 * Fonte: NCP, `move_data.js` — le uniche tre voci con `ignoresScreens: true`.
 */
export const SCREEN_BYPASS_MOVES = new Set([
  'brick break',
  'psychic fangs',
  'raging bull',
])

// ─── Il vocabolario del meteo ────────────────────────────────────────────────

/**
 * I sei nomi di meteo che il motore riconosce. Tutto il resto o si traduce in
 * uno di questi, o non esiste.
 */
export const METEO_CANONICI = Object.freeze([
  'sun', 'rain', 'sand', 'snow', 'harsh sunshine', 'heavy rain',
])

/**
 * I nomi morti, e quello vivo in cui si traducono.
 *
 * ─── PERCHÉ `hail` NON È UN SINONIMO ───────────────────────────────────────
 * La grandine, in Champions, non esiste: dalla nona generazione la condizione
 * è la neve, che invece della sfilza di danni a fine turno dà +50% di Difesa
 * ai Pokémon di tipo Ghiaccio. Non sono due nomi della stessa cosa, sono due
 * meccaniche di cui una sola è ancora in gioco.
 *
 * Quindi qui non stiamo "accettando anche `hail`". Stiamo dicendo che chi
 * scrive `hail` — un link condiviso vecchio, un caso di test ereditato — sta
 * nominando una cosa che oggi si chiama neve, e la traduciamo una volta sola
 * in ingresso invece di ricordarcene in ogni confronto.
 *
 * `sandstorm` è un caso più banale: è lo stesso meteo, scritto lungo.
 *
 * ─── QUESTA DECISIONE ERA GIÀ PRESA ────────────────────────────────────────
 * `scripts/ncp/mappatura.mjs` mappa `hail: 'Snow'` e `sandstorm: 'Sand'` da
 * quando esiste l'harness (sessione H), e il commento lì lo dichiara. Cioè:
 * all'oracolo dicevamo "neve" da cinquecento casi, e al nostro motore
 * continuavamo a dire "grandine". L'unica divergenza viva rimasta —
 * `B2-weather-hail-039` — non era una meccanica sbagliata, era una parola che
 * il motore non conosceva.
 *
 * Da notare che NCP, letteralmente, il bonus lo dà solo sotto `"Snow"`
 * (`damage_MASTER.js` riga 2065): la sua `"Hail"` è la grandine vecchia, che
 * serve alle generazioni precedenti. Noi quelle non le calcoliamo.
 */
const METEO_LEGACY = Object.freeze({
  hail: 'snow',
  sandstorm: 'sand',
})

/**
 * Porta un nome di meteo alla forma canonica.
 *
 * Si applica UNA volta, all'ingresso del motore, e da lì in poi ogni confronto
 * è con un nome canonico. È il contrario di quello che facevamo prima, cioè
 * elencare i sinonimi in ogni punto in cui il meteo veniva letto: `calcStat`
 * ne conosceva due, `calcEOT` tre, `WEATHER_BALL_TYPE` otto, `speedOrder`
 * otto. Quattro liste che si potevano disallineare — e infatti erano
 * disallineate.
 *
 * Un nome non riconosciuto torna `null`, cioè "nessun meteo": è la stessa
 * cosa che il motore già faceva con una stringa vuota, e vale come difesa
 * contro un `?share=` malformato.
 *
 * @param {string|null|undefined} meteo
 * @returns {string|null} uno dei `METEO_CANONICI`, oppure null
 */
export function normalizzaMeteo(meteo) {
  if (!meteo) return null
  const s = String(meteo).trim().toLowerCase()
  const tradotto = METEO_LEGACY[s] ?? s
  return METEO_CANONICI.includes(tradotto) ? tradotto : null
}

// ─── Ricerca del KO ──────────────────────────────────────────────────────────

/**
 * Quanti colpi al massimo cerca `findBestNHKO` prima di dire "nessun KO".
 *
 * Era 6 fino alla sessione B, quando la ricorsione esponenziale rendeva
 * proibitivo salire. Con la programmazione dinamica il costo è lineare nei
 * colpi, quindi 9 non si sente. Sopra i 9 turni la domanda smette di avere
 * senso pratico in doubles: la partita è finita per altre ragioni.
 *
 * Chi legge questa costante: `lib/damage.js` (che la ri-esporta per
 * compatibilità) e, dalla sessione F, il ReportPanel per la scritta
 * "nessun KO in N turni".
 */
export const MAX_HITS = 9

/**
 * ─── LE MOSSE SU CUI PARENTAL BOND NON SI ATTIVA ────────────────────────────
 *
 * Questo elenco NON viene dal riferimento, ed è l'unico punto del motore in
 * cui ci discostiamo da lui di proposito. Va quindi letto sapendo cos'è.
 *
 * Il riferimento applica Parental Bond a ogni mossa che non sia già
 * multi-colpo e che non colpisca più bersagli insieme. Nel gioco non è così:
 * ci sono mosse su cui il secondo colpo non arriva, e il riferimento non le
 * modella perché il suo scopo è il numero di un colpo, non la sequenza del
 * turno.
 *
 * ─── LA FONTE, E LA CATENA DI CORREZIONI CHE HA RICHIESTO ──────────────────
 *
 * `wiki.pokemoncentral.it/Amorefiliale`, sezione Effetti, **corretta da
 * Simone su tre punti**. La wiki elenca una decina di famiglie escluse; delle
 * sue esclusioni queste quattro sono le uniche che ci riguardano, e due voci
 * della wiki sono state tolte perché sbagliate:
 *
 *   MOSSE A CARICAMENTO — la wiki le esclude, e sbaglia. Con Parental Bond
 *   la mossa carica al primo turno e al secondo colpisce DUE volte. Il
 *   riferimento fa già così, quindi non c'è niente da aggiungere.
 *
 *   UPROAR — la wiki la esclude, e sbaglia. Sceglie un bersaglio singolo fra
 *   gli avversari adiacenti, quindi non è come Terremoto che li colpisce
 *   tutti insieme: l'abilità si attiva e colpisce due volte. Anche qui il
 *   riferimento ha ragione.
 *
 * Le mosse a danno fisso e le OHKO che la wiki elenca non compaiono qui
 * perché da noi hanno potenza 0: al calcolo del danno non arrivano.
 *
 * ─── PERCHÉ IL SECONDO COLPO NON C'È ───────────────────────────────────────
 *
 * Due ragioni diverse, e vale la pena distinguerle perché una delle due non è
 * una regola dell'abilità:
 *
 *   explosion, self-destruct   il primo colpo manda KO CHI ATTACCA, quindi un
 *                              secondo colpo non può esistere. Non è
 *                              un'esclusione, è una conseguenza — ma il numero
 *                              che l'app deve mostrare è lo stesso.
 *
 *   rollout, ice ball          l'abilità viene ignorata del tutto: la mossa
 *                              colpisce una volta per turno come farebbe con
 *                              qualunque altro Pokémon.
 *
 * ─── DOVE SI VEDE LA DIVERGENZA ────────────────────────────────────────────
 *
 * `parentalBond.test.js` la elenca caso per caso: su queste quattro il
 * confronto col riferimento è DIVERSO di proposito, ed è scritto lì come
 * fatto rosso-o-verde invece che come nota.
 *
 * Explosion e Self-Destruct sono mosse ad area: in doppi il riferimento le
 * esclude già da sé, e la divergenza resta solo quando in campo è rimasto un
 * bersaglio solo.
 */
export const MOSSE_SENZA_PARENTAL_BOND = new Set([
  'explosion',
  'self-destruct',
  'rollout',
  'ice ball',
])
/**
 * ─── LE QUATTRO MOSSE CHE DAMP SPEGNE ───────────────────────────────────────
 *
 * Trascritte da `damage_MASTER.js:1138`, che le elenca per nome:
 *
 *     if ((defAbility === "Damp" || attacker.ability === "Damp") &&
 *         ["Self-Destruct", "Explosion", "Mind Blown", "Misty Explosion"]
 *           .indexOf(move.name) !== -1) { ... return { damage: [0] } }
 *
 * ─── PERCHÉ QUESTA LISTA STA QUI E NON IN `FLAG_MOSSE` ─────────────────────
 *
 * Perché nel vendor non c'è un flag da trascrivere: è un elenco di nomi
 * scritto dentro la condizione. `FLAG_MOSSE` serve quando NCP classifica le
 * mosse e noi copiamo la classificazione; qui non classifica niente, nomina
 * quattro mosse. Inventare un flag `esplosiva` che il vendor non ha vorrebbe
 * dire dedurre una categoria dove il riferimento fa un elenco.
 *
 * È la seconda lista di nomi nel motore dopo `MOSSE_SENZA_PARENTAL_BOND`, e
 * con una differenza che conta: quella lì registra dove DIVERGIAMO dal
 * riferimento e la fonte è una wiki, questa è trascritta dall'oracolo
 * eseguibile e ci fa combaciare con lui.
 *
 * ─── DUE LATI, NON UNO ─────────────────────────────────────────────────────
 *
 * La condizione guarda `defAbility === "Damp" || attacker.ability === "Damp"`.
 * Non è una difesa: chi ha Damp spegne queste mosse anche a sé stesso. Un
 * motore che controllasse solo il difensore sarebbe metà abilità con l'aria
 * di essere intera — lo stesso errore che Unaware invitava a fare.
 */
export const MOSSE_ANNULLATE_DA_DAMP = new Set([
  'self-destruct',
  'explosion',
  'mind blown',
  'misty explosion',
])

/**
 * ─── LE DIECI ABILITÀ CHE MOLD BREAKER NON RIESCE A IGNORARE ────────────────
 *
 * Trascritte da `damage_MASTER.js:999`, che le elenca per nome:
 *
 *     var isIgnoreable = ['Shadow Shield', 'Full Metal Body', 'Prism Armor',
 *         'As One', 'Protosynthesis', 'Quark Drive', 'Tablets of Ruin',
 *         'Vessel of Ruin', 'Sword of Ruin', 'Beads of Ruin']
 *         .indexOf(defAbility) == -1 && defItem !== "Ability Shield";
 *
 * ─── PERCHÉ UNA LISTA QUI E NON UN CAMPO IN `ABILITY_EFFECTS` ──────────────
 *
 * Perché un campo `nonIgnorabile` mentirebbe al registro del divario.
 *
 * Quattro di queste dieci — le «of Ruin» — non hanno oggi nessuna voce in
 * `ABILITY_EFFECTS`: non le calcoliamo, e il badge «non calcolata» lo dice.
 * Ma `haEffetto` (in `scripts/campi-meta.mjs`) considera calcolata qualunque
 * voce con almeno un campo non-meta: scrivere `{ nonIgnorabile: true }` le
 * farebbe sparire dal divario senza che il motore ne calcoli niente.
 *
 * È lo stesso motivo per cui il riferimento stesso le tiene in un elenco
 * dentro la funzione invece che addosso alle abilità.
 *
 * ─── IL CONFINE SUI NOMI ───────────────────────────────────────────────────
 *
 * L'elenco porta anche `defItem !== "Ability Shield"`, cioè lo strumento che
 * protegge l'abilità dall'essere ignorata. Nei nostri `items.json` non esiste,
 * quindi quella metà non è trascritta: come `gen !== 4`, è una condizione che
 * non ha nulla su cui essere vera. Il giorno che l'oggetto entrasse, il posto
 * dove aggiungerlo è la funzione che legge questo insieme.
 */
export const ABILITA_NON_IGNORABILI = new Set([
  'shadow-shield',
  'full-metal-body',
  'prism-armor',
  'as-one',
  'protosynthesis',
  'quark-drive',
  'tablets-of-ruin',
  'vessel-of-ruin',
  'sword-of-ruin',
  'beads-of-ruin',
])

/**
 * ─── LE MOSSE CHE IGNORANO L'ABILITÀ DEL BERSAGLIO ──────────────────────────
 *
 * Trascritte da `damage_MASTER.js:1002`, che ne elenca nove:
 *
 *     var isIgnoreMove = ["Moongeist Beam", "Sunsteel Strike", "Photon Geyser",
 *         "Searing Sunraze Smash", "Menacing Moonraze Maelstrom",
 *         "Light That Burns the Sky", 'G-Max Drum Solo', 'G-Max Fireball',
 *         'G-Max Hydrosnipe'].indexOf(move.name) !== -1;
 *
 * Fanno lo stesso di Mold Breaker senza che nessuno abbia l'abilità.
 *
 * ─── PERCHÉ TRE E NON NOVE ─────────────────────────────────────────────────
 *
 * Perché sei di quelle nove non esistono nei nostri `moves.json`: le tre mosse
 * Z (Searing Sunraze Smash, Menacing Moonraze Maelstrom, Light That Burns the
 * Sky) e le tre G-Max. Non è una scelta di modello, è il contenuto dei dati —
 * e se un giorno entrassero, il generatore dei dati le porterebbe e questa
 * lista andrebbe allungata a mano.
 *
 * Il test che accompagna questa costante misura esattamente quello: quali
 * delle nove esistono. Se il conto cambia, diventa rosso invece di restare
 * silenziosamente incompleto.
 */
export const MOSSE_CHE_IGNORANO_ABILITA = new Set([
  'moongeist beam',
  'sunsteel strike',
  'photon geyser',
])

/**
 * ─── I SETTE STRUMENTI CHE KLUTZ NON ANNULLA ────────────────────────────────
 *
 * Trascritti da `checkKlutz` (`damage_MASTER.js:448`):
 *
 *     if (['Macho Brace', 'Power Anklet', 'Power Band', 'Power Belt',
 *          'Power Bracer', 'Power Lens', 'Power Weight']
 *         .indexOf(pokemon.item) === -1) {
 *         pokemon.item = "Klutz";      // cioè: lo strumento non c'è più
 *     }
 *
 * Klutz spegne lo strumento di chi ce l'ha. Questi sette no — sono gli attrezzi
 * da allenamento, che continuano a pesare sulla Velocità anche con Klutz.
 *
 * ─── UNO SU SETTE ESISTE NEI NOSTRI DATI ───────────────────────────────────
 *
 * Solo `macho brace`. Gli altri sei — Power Anklet, Power Band, Power Belt,
 * Power Bracer, Power Lens, Power Weight — in `items.json` non ci sono.
 *
 * Sono scritti lo stesso, e non per completezza: la lista è l'eccezione a una
 * regola che ANNULLA. Tenerne una parte vorrebbe dire che il giorno in cui uno
 * dei sei entrasse nei dati, Klutz comincerebbe a spegnerlo in silenzio — e un
 * effetto che sparisce non lascia tracce come un effetto che compare.
 *
 * Il test che accompagna questa costante misura quanti dei sette esistono, così
 * se il conto cambia diventa rosso invece di restare una nota vecchia.
 */
export const STRUMENTI_IMMUNI_A_KLUTZ = new Set([
  'macho brace',
  'power anklet',
  'power band',
  'power belt',
  'power bracer',
  'power lens',
  'power weight',
])

/**
 * ═══ I PUNTI SALUTE, E LE TRE SOGLIE CHE IL RIFERIMENTO LEGGE ══════════════
 *
 * Otto abilita' guardano i punti salute, e lo fanno su tre soglie diverse:
 *
 *   esattamente pieni   Multiscale, Shadow Shield, Tera Shell
 *                       (`damage_MASTER.js:2360`, `damage_SV.js:135`)
 *   <= la meta'         Defeatist (`:1925`)
 *   <= un terzo         Overgrow, Blaze, Torrent, Swarm (`:1942-1945`)
 *
 * ─── PERCHE' TRE FUNZIONI E NON UN NUMERO ──────────────────────────────────
 *
 * Perche' nel riferimento sono tre confronti scritti tre volte, con due
 * differenze che si perderebbero unificandoli:
 *
 *   · «pieni» e' `===`, non `>=`. Non e' pignoleria: e' l'unica soglia che
 *     un solo punto in meno fa cadere, ed e' il modo in cui l'harness la
 *     esprime da sempre (`maxHP - 1`).
 *   · le altre due sono `<=` su una FRAZIONE non arrotondata: `maxHP / 3`,
 *     non `floor(maxHP / 3)`. Con 100 punti salute massimi la soglia e'
 *     33,33 e un Pokemon a 33 ci sta dentro; scrivendo `floor` cambierebbe
 *     solo dove `maxHP` non e' divisibile, cioe' proprio dove nessuno
 *     guarderebbe.
 *
 * ─── E LA TRADUZIONE DALLE VECCHIE LEVETTE ─────────────────────────────────
 *
 * Fino a oggi il modello non aveva i punti salute: aveva due levette, e
 * l'harness le traduceva in punti salute per interrogare il riferimento.
 * Quella traduzione era gia' scritta, verificata contro l'oracolo, ed e'
 * diventata `psDaLevetta` qui sotto — cosi' il motore e l'oracolo leggono la
 * stessa conversione invece di averne due che si somigliano.
 */

/** Vero se questi punti salute sono il massimo. `damage_MASTER.js:2360` */
export function aVitaPiena(ps, psMax) {
  return ps === psMax
}

/** Vero se i punti salute sono a meta' o meno. `damage_MASTER.js:1925` */
export function psSottoLaMeta(ps, psMax) {
  return ps <= psMax / 2
}

/** Vero se i punti salute sono a un terzo o meno. `damage_MASTER.js:1942` */
export function psSottoUnTerzo(ps, psMax) {
  return ps <= psMax / 3
}

/**
 * I punti salute che una vecchia levetta descrive, o `null` se non ne descrive
 * nessuna.
 *
 * E' la traduzione che l'harness fa da sempre per interrogare il riferimento:
 *
 *   `multiscaleActive: false`  → un punto in meno del massimo, che e' il modo
 *                                piu' piccolo di non essere a vita piena
 *   l'interruttore acceso su   → un terzo del massimo, che soddisfa insieme
 *   una delle cinque              la soglia di Blaze e compagnia (<= 1/3) e
 *                                 quella di Defeatist (<= 1/2)
 *
 * Serve finche' l'interfaccia manda le levette invece dei punti salute. Il
 * giorno che manda i numeri, questa funzione resta solo per le squadre salvate
 * prima — e allora la sua casa e' l'importatore, non il motore.
 *
 * @param {number} psMax
 * @param {boolean} pieniSpenti   la levetta della vita piena e' su «no»
 * @param {boolean} vitaBassa     l'interruttore di un'abilita' a vita bassa
 */
export function psDaLevetta(psMax, { pieniSpenti = false, vitaBassa = false } = {}) {
  if (vitaBassa) return Math.floor(psMax / 3)
  if (pieniSpenti) return psMax - 1
  return null
}

/**
 * Le cinque abilita' la cui levetta significa «a vita bassa».
 *
 * L'interruttore che le accende NON e' loro: e' lo stesso di Flash Fire, Plus,
 * Minus, Electromorphosis, Protean e Libero — un unico `abilityOn` che nel
 * riferimento vuol dire cose diverse a seconda dell'abilita' che lo porta.
 * Questa lista dice per QUALI vuol dire punti salute, ed e' la ragione per cui
 * l'interruttore non si potra' togliere nemmeno quando i punti salute ci
 * saranno: per le altre sei continua a voler dire altro.
 */
export const ABILITA_A_VITA_BASSA = new Set([
  'overgrow', 'blaze', 'torrent', 'swarm', 'defeatist',
])

/**
 * ─── LE TRE MOSSE LA CUI POTENZA E' UN'ASSUNZIONE DICHIARATA ────────────────
 *
 * Return, Frustration e Trump Card nel gioco hanno una potenza variabile: le
 * prime due con l'affetto, la terza coi PP rimasti. Il riferimento **non le
 * calcola**, e lo dice: i punti d ed e.iii di `basePowerFunc` sono commenti
 * senza codice sotto, come Psywave e Beat Up.
 *
 *     //d. Friendship based
 *     //   (not done under the assumption that it will always deal max damage)
 *     //d.i. Return
 *     //d.ii. Frustration
 *     ...
 *     //i.vii. Trump Card
 *
 * Non calcolandole, il riferimento cade sul `move.bp` scritto nei suoi dati —
 * 102, 102 e 40 — e da li' in poi le tratta come mosse normali. L'oracolo
 * quindi risponde, e risponde un numero verificabile.
 *
 * ─── PERCHE' QUESTA NON E' UNA TRASCRIZIONE COME LE ALTRE ───────────────────
 *
 * Le mosse a peso, a Velocita' e a stadi hanno una formula da copiare. Queste
 * no: hanno un numero che vale sotto un'IPOTESI, e l'ipotesi non e' la stessa
 * per tutt'e tre.
 *
 *   Return, Frustration   102 e' il MASSIMO. Il riferimento lo dice a voce:
 *                         «assumendo che faccia sempre il danno massimo».
 *                         Nel gioco Return a zero affetto fa 1.
 *   Trump Card            40 e' il MINIMO — il valore con quattro o piu' PP,
 *                         cioe' il caso normale. A un PP solo la mossa vale
 *                         200. Qui il riferimento non commenta niente: usa il
 *                         numero dei suoi dati e basta.
 *   Beat Up               14 e' una MEDIA, ed e' l'unica delle quattro in cui
 *                         il riferimento mostra il conto che ha fatto:
 *                         `move_data.js:2796` scrive
 *                         «average fully evolved atk. stat is ~90. 90/10 + 5
 *                         = 14». Nel gioco la potenza di ogni colpo dipende
 *                         dall'Attacco BASE dell'alleato che lo tira; qui c'e'
 *                         un alleato medio, ipotizzato una volta per tutte.
 *
 * Tre assunzioni diverse — un massimo, un minimo e una media — e nessuna
 * delle tre e' scritta nei nostri dati: `power: 0` per tutt'e quattro. Il numero sta QUI e non in `moves.json` proprio
 * per questo — in `moves.json` sembrerebbe un fatto sulla mossa, e non lo e':
 * e' una scelta, e va letta accanto alla ragione.
 *
 * ─── COSA CAMBIEREBBE SE L'AFFETTO O I PP ENTRASSERO NEL MODELLO ────────────
 *
 * Questa tabella sparirebbe e diventerebbero due formule. E' la stessa forma
 * dell'assunzione «vita piena» dietro Eruption, con una differenza: quella e'
 * verde per costruzione perche' i punti salute non esistono nel modello,
 * questa e' verde perche' e' la stessa assunzione che fa l'oracolo.
 */
/**
 * ─── PERCHE' BEAT UP E' QUI, DOPO ESSERE STATA TENUTA FUORI ────────────────
 *
 * Stava fuori con una motivazione scritta, e la motivazione era sbagliata:
 *
 *     «l'oracolo la calcola con UN colpo solo mentre i nostri dati ne
 *      prevedono da uno a sei: il numero non sarebbe confrontabile»
 *
 * Misurato, e' falso su tutt'e due le meta'.
 *
 * IL RIFERIMENTO HA IL NOSTRO STESSO INTERVALLO. Le sue tabelle sono fusioni
 * profonde (`$.extend(true, ...)`): `MOVES_GSC` definisce Beat Up con
 * `hitRange: [1, 6]` e `MOVES_BW` ne cambia SOLO la potenza a 14. Letto alla
 * generazione di Champions, il dato esce
 *
 *     { bp: 14, type: 'Dark', category: 'Physical', hitRange: [1, 6] }
 *
 * cioe' lo stesso `colpi: [1, 6]` che abbiamo noi.
 *
 * E IL CONTO DEI COLPI NON E' NEL CONFRONTO. Per le multi-colpo il
 * riferimento torna i roll di UN colpo, e quante volte colpisca lo decide
 * altrove. Misurato su tre gia' fatte, roll identici ai nostri con `colpi`
 * tenuto a parte: Bullet Seed e Rock Blast 5, Dual Wingbeat 2. Beat Up ha la
 * stessa forma, e l'oracolo risponde 22-26 per colpo.
 *
 * Non era un'aggiudicazione: era una trascrizione, classificata su una
 * plausibilita' invece che sulla riga che decide.
 */
export const MOSSE_POTENZA_ASSUNTA = Object.freeze({
  'return': 102,
  'frustration': 102,
  'trump card': 40,
  'beat up': 14,
})

/** Vero se la potenza di questa mossa e' un numero assunto, non calcolato. */
export function haPotenzaAssunta(mossa) {
  return mossa in MOSSE_POTENZA_ASSUNTA
}

/**
 * ─── FOUL PLAY ATTACCA CON L'ATTACCO DI CHI SUBISCE ─────────────────────────
 *
 * `calcAttack` punto a (`damage_MASTER.js:1849`), la riga sopra quella di
 * Body Press:
 *
 *     var attackSource = move.name === "Foul Play" ? defender : attacker;
 *     var usesDefenseStat = move.name === "Body Press";
 *
 * Le due mosse sono la stessa idea vista da due lati: Body Press cambia QUALE
 * statistica si legge, Foul Play cambia DI CHI. Da qui in poi il riferimento
 * legge sempre `attackSource` — la base, gli SP, la natura, gli stadi,
 * Imprudenza, il clamp del critico — e una sola volta `attacker`, per Hustle
 * (punto e), che resta di chi la mossa la tira.
 *
 * ─── PERCHE' UN NOME E NON UN CAMPO NEI DATI ────────────────────────────────
 *
 * Perche' nel riferimento e' un nome. Body Press da noi ha `useDefAsStat` in
 * `moves.json`, ma quel campo e' scritto a mano — non e' trascritto da un flag
 * del vendor, che di flag per queste due non ne ha. Aggiungerne un secondo
 * avrebbe dato l'idea di una categoria che il riferimento non ha: li' sono due
 * righe consecutive con due nomi dentro.
 *
 * ─── COS'ERA IL DIFETTO ─────────────────────────────────────────────────────
 *
 * Il motore usava l'Attacco di chi tira. Misurato: Blissey (Attacco 10) contro
 * Garchomp (130), noi 12 e il riferimento 56; col bersaglio a +6, noi 12 e il
 * riferimento 220. Nessun avviso, perche' la mossa una potenza ce l'ha.
 */
export const MOSSE_ATTACCO_AVVERSARIO = new Set(['foul play'])

/** Vero se questa mossa attacca con la statistica di CHI SUBISCE. */
export function usaAttaccoAvversario(mossa) {
  return MOSSE_ATTACCO_AVVERSARIO.has(mossa)
}

/**
 * ─── ACROBATICS: 110 A MANI VUOTE, 55 CON QUALCOSA IN MANO ──────────────────
 *
 * `basePowerFunc` punto g.i (`damage_MASTER.js:1398`):
 *
 *     basePower = attacker.item === 'Flying Gem' || attacker.item === "" ? 110 : 55;
 *
 * Nei nostri dati la potenza scritta e' 55, e il motore usava sempre quella:
 * senza strumento — cioe' il modo normale di usarla — il danno usciva la
 * META'. Misurato 123 contro 244.
 *
 * ─── LO STRUMENTO E' QUELLO VERO, NON QUELLO SPENTO DA KLUTZ ────────────────
 *
 * Il riferimento legge `attacker.item` dopo `checkKlutz`, che NON lo svuota:
 * lo sostituisce con la stringa `"Klutz"` (`:459`). Quindi con Klutz e uno
 * strumento addosso la potenza resta 55, non diventa 110. Da noi va letto lo
 * strumento GREZZO, perche' la nostra chiave post-Klutz e' la stringa vuota —
 * e la stringa vuota qui vuol dire l'opposto.
 */
export const STRUMENTI_CHE_NON_FERMANO_ACROBATICS = new Set(['flying gem'])

/** La potenza di Acrobatics: 110 a mani vuote o con la Volagemma, 55 altrimenti. */
export function potenzaAcrobatics(strumentoGrezzo) {
  const s = String(strumentoGrezzo || '').toLowerCase()
  return s === '' || STRUMENTI_CHE_NON_FERMANO_ACROBATICS.has(s) ? 110 : 55
}

/**
 * ─── LE TRE MOSSE CHE CONTANO GLI STADI ─────────────────────────────────────
 *
 * Punto f di `basePowerFunc` (`damage_MASTER.js:1385-1395`). Due guardano gli
 * stadi di CHI ATTACCA, la terza quelli di CHI SUBISCE — ed e' la ragione per
 * cui sono due liste e non una.
 *
 *     case "Stored Power":
 *     case "Power Trip":
 *         basePower = 20 + 20 * countBoosts(attacker.boosts);
 *     case "Punishment":
 *         basePower = Math.min(200, 60 + 20 * countBoosts(defender.boosts));
 *
 * ─── DUE DI QUESTE NON ERANO NEL DIVARIO, ED E' IL PUNTO ────────────────────
 *
 * Punishment ha `power: 0` nei nostri dati, quindi usciva `null` e almeno
 * portava il segnalino «non calcolata».
 *
 * Stored Power e Power Trip no: hanno `power: 20`, il motore lo usava com'era
 * e mostrava un numero senza avvisi. Con chi attacca a +6 in due statistiche
 * il riferimento dice 260 di potenza e noi dicevamo 20 — misurato, il danno
 * usciva DODICI VOLTE piu' basso. Nessun badge, perche' il registro delle
 * mosse elenca chi esce `null`, e queste uscivano un numero.
 *
 * E' la stessa forma di Eruption, con una differenza che conta: l'assunzione
 * dietro Eruption («il Pokemon e' integro») nessun caso puo' contraddirla,
 * perche' i punti salute non sono nel modello. Gli stadi ci sono, li sceglie
 * l'utente da un menu, e il numero era semplicemente sbagliato.
 *
 * ─── `countBoosts` CONTA SOLO I POSITIVI ────────────────────────────────────
 *
 * `damage_MASTER.js:701`, e le due cose da non perdere sono che i negativi non
 * si sottraggono — un Pokemon a +2 e -2 conta 2, non 0 — e che le statistiche
 * sono cinque: `STATS_GSC = [AT, DF, SA, SD, SP]`, quindi la Velocita' entra
 * e i PS no.
 */
export const MOSSE_STADI_ATTACCANTE = new Set(['stored power', 'power trip'])
export const MOSSE_STADI_DIFENSORE  = new Set(['punishment'])

/** Vero se la potenza di questa mossa si ricava dagli stadi. */
export function haPotenzaDaStadi(mossa) {
  return MOSSE_STADI_ATTACCANTE.has(mossa) || MOSSE_STADI_DIFENSORE.has(mossa)
}

/**
 * La somma degli stadi POSITIVI delle cinque statistiche da combattimento.
 * `damage_MASTER.js:701`
 *
 * @param {{at:number, df:number, sa:number, sd:number, sp:number}} boosts
 */
export function contaStadiPositivi(boosts) {
  let somma = 0
  for (const s of ['at', 'df', 'sa', 'sd', 'sp']) {
    const v = boosts?.[s] ?? 0
    if (v > 0) somma += v
  }
  return somma
}

/**
 * Stored Power e Power Trip: 20 + 20 per ogni stadio positivo di chi attacca.
 * Nessun tetto scritto — a +6 su cinque statistiche fa 620, e il riferimento
 * lo lascia salire.
 * `damage_MASTER.js:1388`
 */
export function potenzaDaStadiAttaccante(boosts) {
  return 20 + 20 * contaStadiPositivi(boosts)
}

/**
 * Punishment: 60 + 20 per ogni stadio positivo di chi SUBISCE, col tetto a 200.
 * Il tetto c'e' qui e non nell'altra, ed e' scritto cosi' nel riferimento.
 * `damage_MASTER.js:1393`
 */
export function potenzaDaStadiDifensore(boosts) {
  return Math.min(200, 60 + 20 * contaStadiPositivi(boosts))
}

/**
 * ─── LE OTTO MOSSE LA CUI POTENZA VIENE DAI PUNTI SALUTE ────────────────────
 *
 * Punto c di `basePowerFunc` (`damage_MASTER.js:1350-1373`), il blocco fra
 * quello del peso e quello dell'affetto. Tre famiglie, tre formule diverse, e
 * due leggono chi tira mentre la terza legge chi subisce.
 *
 *     //c.i. Eruption, Water Spout, Dragon Energy
 *     basePower = Math.max(1, Math.floor(150 * attacker.curHP / attacker.maxHP));
 *
 *     //c.ii. Flail, Reversal
 *     var p = Math.floor(48 * attacker.curHP / attacker.maxHP);
 *     basePower = p <= 1 ? 200 : p <= 4 ? 150 : p <= 9 ? 100
 *               : p <= 16 ? 80 : p <= 32 ? 40 : 20;
 *
 *     //c.iii. Crush Grip, Wring Out, Hard Press
 *     basePower = Math.floor(pokeRound(120 * 100
 *               * Math.floor(defender.curHP * 0x1000 / defender.maxHP) / 0x1000) / 100);
 *
 * ─── TRE DI QUESTE NON ERANO NEL DIVARIO, ED E' IL PUNTO ────────────────────
 *
 * Eruption, Water Spout e Dragon Energy hanno `power: 150` nei nostri dati: il
 * motore quel 150 lo usava sempre e mostrava un numero senza avvisi. E'
 * l'assunzione che `CONTRIBUTING.md` dichiara da sessioni — «il Pokemon e'
 * integro» — e finche' i punti salute non c'erano era vera per costruzione.
 *
 * Adesso i punti salute ci sono, e quella riga puo' finalmente sbagliare. Un
 * Torkoal a meta' vita tira un Eruption da 75, non da 150.
 *
 * ─── LA TERZA FORMULA E' SCRITTA IN VIRGOLA FISSA, E RESTA COSI' ────────────
 *
 * `Math.floor(defender.curHP * 0x1000 / defender.maxHP)` e' la frazione di
 * vita in dodicesimi di 4096, e da li' in poi si moltiplica per 120 (o 100) e
 * per 100, si arrotonda col `pokeRound` del gioco e si divide per 100.
 *
 * Riscritta come `Math.round(120 * ps / psMax)` darebbe quasi sempre lo stesso
 * numero e ogni tanto no — che e' il modo peggiore di sbagliare. Si copia.
 *
 * ─── E LA SOGLIA DI FLAIL E' A GRADINI SU UN QUARANTOTTESIMO ────────────────
 *
 * Non su una percentuale: `48 * curHP / maxHP` troncato. Con 48 al posto di
 * 100 i gradini cadono in punti che una percentuale non riproduce, e il primo
 * — `p <= 1`, cioe' meno di un quarantottesimo — e' la potenza 200.
 */
export const MOSSE_POTENZA_PS_ATTACCANTE = new Set([
  'eruption', 'water spout', 'dragon energy',
])
export const MOSSE_POTENZA_PS_FLAIL = new Set(['flail', 'reversal'])
export const MOSSE_POTENZA_PS_BERSAGLIO = Object.freeze({
  'crush grip': 120,
  'wring out': 120,
  'hard press': 100,
})

/** Vero se la potenza di questa mossa si ricava dai punti salute. */
export function haPotenzaDaiPuntiSalute(mossa) {
  return MOSSE_POTENZA_PS_ATTACCANTE.has(mossa)
    || MOSSE_POTENZA_PS_FLAIL.has(mossa)
    || mossa in MOSSE_POTENZA_PS_BERSAGLIO
}

/**
 * Eruption, Water Spout, Dragon Energy: 150 scalato sulla frazione di vita di
 * chi tira, col pavimento a 1. `damage_MASTER.js:1354`
 */
export function potenzaDaPsAttaccante(ps, psMax) {
  return Math.max(1, Math.floor(150 * ps / psMax))
}

/**
 * Flail e Reversal: sei gradini su `48 * vita` troncato.
 * `damage_MASTER.js:1360`
 */
export function potenzaFlail(ps, psMax) {
  const p = Math.floor(48 * ps / psMax)
  return p <= 1 ? 200 : p <= 4 ? 150 : p <= 9 ? 100 : p <= 16 ? 80 : p <= 32 ? 40 : 20
}

/**
 * Crush Grip, Wring Out (120) e Hard Press (100): la frazione di vita di CHI
 * SUBISCE, in virgola fissa. `damage_MASTER.js:1367` e `:1371`
 *
 * @param {number} base 120 per le prime due, 100 per Hard Press
 */
export function potenzaDaPsBersaglio(ps, psMax, base) {
  const frazione = Math.floor(ps * 0x1000 / psMax)
  return Math.floor(pokeRound(base * 100 * frazione / 0x1000) / 100)
}

/**
 * ─── LE DUE MOSSE LA CUI POTENZA VIENE DALLA VELOCITA' ──────────────────────
 *
 * Punto a di `basePowerFunc` (`damage_MASTER.js:1305-1316`), cioe' il blocco
 * subito SOPRA quello delle mosse a peso. Stessa forma: `power: 0` nei dati e
 * la potenza vera ricavata da una statistica dei due Pokemon.
 *
 *     case "Gyro Ball":
 *         basePower = Math.min(150, Math.floor(25 * defender.stats[SP] / attacker.stats[SP]));
 *     case "Electro Ball":
 *         var r = (defender.stats[SP] == 0) ? 0 : Math.floor(attacker.stats[SP] / defender.stats[SP]);
 *         basePower = r >= 4 ? 150 : r >= 3 ? 120 : r >= 2 ? 80 : r >= 1 ? 60 : 40;
 *
 * ─── LE DUE NON SONO SIMMETRICHE, E SEMBRANO ────────────────────────────────
 *
 * Gyro Ball e' una FORMULA continua col tetto a 150: piu' sei lento, piu' fai
 * male, e ogni punto di Velocita' sposta il numero. Electro Ball e' una SCALA
 * a cinque gradini sul rapporto INTERO: fra 1,0 e 1,9 volte la Velocita' del
 * bersaglio la potenza e' 60 e non si muove.
 *
 * Scriverle con la stessa forma — due catene di soglie, o due divisioni —
 * sarebbe sembrato piu' ordinato e avrebbe cambiato i numeri.
 *
 * ─── QUELLO CHE MANCA IN GYRO BALL, E CHE NON SI AGGIUNGE ───────────────────
 *
 * Nel gioco Gyro Ball ha una potenza minima di 1. Il riferimento quel minimo
 * non ce l'ha: contro un bersaglio abbastanza lento `Math.floor` puo' dare 0.
 * Non si aggiunge, perche' qui si trascrive — e se un giorno lo si vuole, e'
 * un'aggiudicazione da registrare, non una svista da correggere.
 *
 * La divisione per zero non e' un caso reale (nessun Pokemon ha Velocita' 0
 * calcolata) ma Electro Ball il controllo ce l'ha nel riferimento, quindi ce
 * l'ha anche qui: si copia la riga, non il ragionamento sulla riga.
 *
 * ─── QUALE VELOCITA' ────────────────────────────────────────────────────────
 *
 * `stats[SP]`, che nell'ingresso alto e' la Velocita' EFFETTIVA — stadi,
 * Ferrolimo, Ferroblocco, paralisi, abilita' meteo, paradosso
 * (`damage_SV.js:43-53`). E' la stessa che legge l'ordine di turno di
 * Analytic, ed e' la ragione per cui queste due mosse non si potevano fare
 * prima che quella riga fosse corretta: sarebbero nate sbagliate.
 */
export const MOSSE_POTENZA_DA_VELOCITA = new Set(['gyro ball', 'electro ball'])

/** Vero se la potenza di questa mossa si ricava dalla Velocita'. */
export function haPotenzaDaVelocita(mossa) {
  return MOSSE_POTENZA_DA_VELOCITA.has(mossa)
}

/**
 * La potenza di Gyro Ball: 25 x (Velocita' del bersaglio / la propria),
 * troncata, col tetto a 150.
 * `damage_MASTER.js:1308`
 */
export function potenzaGyroBall(speAttaccante, speDifensore) {
  if (speAttaccante <= 0) return 150
  return Math.min(150, Math.floor(25 * speDifensore / speAttaccante))
}

/**
 * La potenza di Electro Ball: cinque gradini sul rapporto INTERO fra la
 * propria Velocita' e quella del bersaglio.
 * `damage_MASTER.js:1313`
 */
export function potenzaElectroBall(speAttaccante, speDifensore) {
  const r = speDifensore === 0 ? 0 : Math.floor(speAttaccante / speDifensore)
  return r >= 4 ? 150 : r >= 3 ? 120 : r >= 2 ? 80 : r >= 1 ? 60 : 40
}

/**
 * ─── LE QUATTRO MOSSE LA CUI POTENZA VIENE DAL PESO ─────────────────────────
 *
 * Nei dati hanno `power: 0`, che il motore tratta come «non calcolabile»: la
 * potenza vera non è scritta nella mossa, si ricava dal peso dei due Pokémon.
 *
 * Trascritte da `basePowerFunc` punto b (`damage_MASTER.js:1318-1347`), che le
 * divide in due famiglie con due tabelle diverse.
 *
 * ─── LE DUE TABELLE, COPIATE E NON RICOSTRUITE ─────────────────────────────
 *
 * Sono scritte come catene di ternari nel riferimento, e qui restano catene:
 * le soglie sono `>=`, il confronto è sul peso in VIRGOLA MOBILE — nessun
 * arrotondamento, e i nostri dati vanno da 0,1 a 999,9 kg.
 *
 *     Low Kick, Grass Knot     guardano il peso del BERSAGLIO
 *     Heavy Slam, Heat Crash   guardano il RAPPORTO attaccante / bersaglio
 *
 * ─── PERCHÉ UNA LISTA DI NOMI E NON UN FLAG ────────────────────────────────
 *
 * Perché nel vendor sono quattro `case` di uno `switch` sul nome della mossa,
 * non un campo che si possa trascrivere. Stessa forma di
 * `MOSSE_ANNULLATE_DA_DAMP` e per la stessa ragione.
 */
export const MOSSE_PESO_BERSAGLIO = new Set(['low kick', 'grass knot'])
export const MOSSE_PESO_RAPPORTO  = new Set(['heavy slam', 'heat crash'])

/** Vero se la potenza di questa mossa si ricava dal peso invece che dai dati. */
export function haPotenzaDaPeso(mossa) {
  return MOSSE_PESO_BERSAGLIO.has(mossa) || MOSSE_PESO_RAPPORTO.has(mossa)
}

/**
 * Low Kick e Grass Knot: la potenza dal peso del bersaglio.
 * `damage_MASTER.js:1323`
 */
export function potenzaDaPeso(peso) {
  return peso >= 200 ? 120
    : peso >= 100 ? 100
    : peso >= 50 ? 80
    : peso >= 25 ? 60
    : peso >= 10 ? 40
    : 20
}

/**
 * Heavy Slam e Heat Crash: la potenza dal rapporto fra i due pesi.
 * `damage_MASTER.js:1336`
 *
 * Nota che la catena è più corta dell'altra e non ha il gradino più basso: sotto
 * il rapporto 2 la potenza è 40 e non scende oltre.
 */
export function potenzaDaRapportoPeso(rapporto) {
  return rapporto >= 5 ? 120
    : rapporto >= 4 ? 100
    : rapporto >= 3 ? 80
    : rapporto >= 2 ? 60
    : 40
}

/**
 * ─── LE CINQUE MOSSE IL CUI DANNO E' I PUNTI SALUTE ─────────────────────────
 *
 * Punti b e c di `setDamage` (`damage_MASTER.js:1221-1254`), cioe' i due
 * blocchi SOPRA quello del danno fisso che il progetto ha gia'. Stessa forma:
 * il danno non passa dalla formula, e' un numero solo.
 *
 *     //b. Defender HP Dependent
 *     if (["Super Fang", "Nature's Madness", "Ruination"].includes(move.name)) {
 *         def_curHP = Math.floor(defender.curHP / 2);
 *         if (isParentBond) def_curHP = Math.floor(def_curHP * 3 / 2);
 *         return { damage: [def_curHP] };
 *     }
 *
 *     //c. Attacker HP Dependent
 *     if (move.name === "Endeavor") {
 *         var endvr_dmg = 0;
 *         if (attacker.curHP < defender.curHP) endvr_dmg = defender.curHP - attacker.curHP;
 *         return { damage: [endvr_dmg] };
 *     }
 *     if (move.name === "Final Gambit") return { damage: [attacker.curHP] };
 *
 * ─── TRE MODI DIVERSI DI LEGGERE LA STESSA COSA ─────────────────────────────
 *
 *   Super Fang & c.  META' dei punti salute di CHI SUBISCE
 *   Endeavor         la DIFFERENZA fra i due, e zero se chi tira sta meglio
 *   Final Gambit     TUTTI i punti salute di CHI TIRA
 *
 * Endeavor e' l'unica mossa del motore che legge i punti salute di tutt'e due
 * i lati nella stessa riga, ed e' anche l'unica che puo' tornare zero senza
 * che ci sia un'immunita' di mezzo: un colpo che arriva e non fa niente.
 *
 * ─── COSA HO LASCIATO FUORI, E PERCHE' ──────────────────────────────────────
 *
 *   Guardian of Alola  non e' nei nostri dati (e' una mossa Z). Il riferimento
 *                      ce l'ha nello stesso `else if`, e non si trascrive una
 *                      riga per una mossa che nessuno puo' scegliere.
 *   `isDynamax`        il Dynamax non e' nel nostro modello.
 *   `gen == 9.5`       non e' la nostra generazione: Champions e' la 10.
 *
 * ─── PARENTAL BOND, ED E' UN TERZO MOLTIPLICATORE ──────────────────────────
 *
 * Su Super Fang e famiglia il riferimento fa `×3/2`, non `×2` come sulle
 * mosse a danno fisso e non `×1` come sulle mosse KO. Tre famiglie nello
 * stesso blocco, tre comportamenti: e' il motivo per cui non c'e' una regola
 * sola da scrivere da qualche parte, e ognuna se lo porta scritto addosso.
 */
export const MOSSE_META_PS_BERSAGLIO = new Set([
  'super fang', 'natures madness', 'ruination',
])

/** Vero se il danno di questa mossa e' i punti salute di qualcuno. */
export function haDannoDaiPuntiSalute(mossa) {
  return MOSSE_META_PS_BERSAGLIO.has(mossa)
    || mossa === 'endeavor'
    || mossa === 'final gambit'
}

/**
 * Il danno di una mossa che legge i punti salute, o `null` se non e' una di
 * quelle. `damage_MASTER.js:1221-1254`
 *
 * @param {string} mossa
 * @param {number} psAtk  punti salute correnti di chi tira
 * @param {number} psDif  punti salute correnti di chi subisce
 * @param {boolean} parentalBond
 */
export function dannoDaiPuntiSalute(mossa, psAtk, psDif, parentalBond = false) {
  if (MOSSE_META_PS_BERSAGLIO.has(mossa)) {
    const meta = Math.floor(psDif / 2)
    return parentalBond ? Math.floor(meta * 3 / 2) : meta
  }
  // Endeavor pareggia: porta il bersaglio ai punti salute di chi tira, e se
  // chi tira sta gia' peggio non fa niente. Il riferimento non lo raddoppia
  // con Parental Bond, e nemmeno noi: la riga li' non lo nomina.
  if (mossa === 'endeavor') return psAtk < psDif ? psDif - psAtk : 0
  if (mossa === 'final gambit') return psAtk
  return null
}

/**
 * ─── LE QUATTRO MOSSE A DANNO FISSO ─────────────────────────────────────────
 *
 * Il danno non passa dalla formula: è un numero deciso in partenza. Nei dati
 * hanno `power: 0` come le mosse a peso e le mosse KO, e per la stessa ragione
 * fino a questa sessione uscivano `null` — cioè `~` nella matrice, che è il
 * disegno di una mossa di stato. Seismic Toss sembrava Protect.
 *
 * Trascritte dai punti d ed e di `setDamage` (`damage_MASTER.js:1256-1275`),
 * che sono due blocchi separati e restano due:
 *
 *     //d. Set Damage (Sonic Boom, Dragon Rage)
 *     if (move.name === "Sonic Boom")  return { damage: [20] }
 *     if (move.name === "Dragon Rage") return { damage: [40] }
 *
 *     //e. Level Dependent Damage (Seismic Toss, Night Shade)
 *     if (move.name === "Seismic Toss" || move.name === "Night Shade") {
 *         var lv = attacker.level; …
 *         return { damage: [lv] }
 *     }
 *
 * Il punto f — le mosse KO — è il blocco subito dopo, ed è già nel motore.
 *
 * ─── PERCHÉ DUE STRUTTURE E NON UNA ────────────────────────────────────────
 *
 * Perché nel riferimento sono due cose diverse. Il punto d ha il numero
 * scritto dentro la condizione; il punto e non ha un numero affatto, legge il
 * livello di chi attacca. Unirle in una mappa sola vorrebbe dire scrivere
 * `50` accanto a Seismic Toss, cioè trasformare una lettura in una costante —
 * e a livello 100 quella costante sarebbe sbagliata.
 *
 * ─── PERCHÉ NOMI E NON UN FLAG ─────────────────────────────────────────────
 *
 * Perché nel vendor non c'è un campo da trascrivere: c'è un `if` sul nome
 * della mossa. `koSecco` esiste perché il vendor ha `isOHKO`; qui non ha
 * niente, e inventare un `dannoFisso` nei dati vorrebbe dire dedurre una
 * categoria dove il riferimento fa un elenco. Stessa forma di
 * `MOSSE_ANNULLATE_DA_DAMP` e delle quattro mosse a peso, per la stessa
 * ragione.
 *
 * ─── COSA NON LE TOCCA, MISURATO ───────────────────────────────────────────
 *
 * Niente della catena del danno: efficacia, STAB, stadi, natura, strumenti,
 * schermi, meteo, abilità del difensore, bersaglio doppio. Il numero resta
 * quello. L'unica cosa che le ferma è l'immunità di tipo, che nel riferimento
 * sta in `immunityChecks` — cioè PRIMA di `setDamage` — ed è il motivo per cui
 * Night Shade su un Normale e Seismic Toss su uno Spettro escono zero senza
 * passare di qui. Le quattordici sonde stanno in `mosseADannoFisso.test.js`.
 */
export const MOSSE_DANNO_FISSO = Object.freeze({
  'sonic boom': 20,
  'dragon rage': 40,
})
export const MOSSE_DANNO_DA_LIVELLO = new Set(['seismic toss', 'night shade'])

/**
 * Il danno fisso di questa mossa, o `null` se non è una delle quattro.
 *
 * `livello` è `attacker.level` del riferimento, non la costante `LEVEL`: il
 * motore accetta un livello per chiamata, e il punto e legge quello.
 */
export function dannoFisso(mossa, livello) {
  if (mossa in MOSSE_DANNO_FISSO) return MOSSE_DANNO_FISSO[mossa]
  return MOSSE_DANNO_DA_LIVELLO.has(mossa) ? livello : null
}

/** Vero se il danno di questa mossa è un numero deciso, non la formula. */
export function haDannoFisso(mossa) {
  return mossa in MOSSE_DANNO_FISSO || MOSSE_DANNO_DA_LIVELLO.has(mossa)
}

/**
 * ─── CHI ENTRA NEL CALCOLO, E CHI ESCE `null` ───────────────────────────────
 *
 * La riga d'ingresso del motore, scritta qui perché ha due lettori e non uno.
 *
 * Il primo è `calculateDamage`, che la usa per decidere se proseguire. Il
 * secondo è `scripts/gen-gap-noti.mjs`, che genera l'elenco delle mosse col
 * badge «non calcolata»: quell'elenco è ESATTAMENTE il complemento di questa
 * condizione fra le mosse che il riferimento tratta come offensive.
 *
 * Scriverla due volte sarebbe il modo più comodo di far mentire il badge: il
 * giorno che qualcuno aggiunge una famiglia al motore e non alla copia, l'app
 * calcolerebbe la mossa e continuerebbe a dire di non calcolarla. È lo stesso
 * difetto che `gap.test.js` racconta per le abilità — due liste nate in due
 * posti, e niente che le tenga allineate — e qui si evita alla radice invece
 * che con un controllo a valle.
 *
 * Le quattro condizioni, in ordine di quanto sono comuni:
 *
 *   `power`      la stragrande maggioranza: la potenza sta nei dati
 *   peso         Low Kick, Grass Knot, Heavy Slam, Heat Crash
 *   Velocita'    Gyro Ball, Electro Ball
 *   stadi        Stored Power, Power Trip, Punishment
 *   assunta      Return, Frustration, Trump Card — un numero, non una formula
 *   punti salute Super Fang e famiglia, Endeavor, Final Gambit — il DANNO;
 *                Eruption e famiglia, Flail, Crush Grip — la POTENZA
 *   `koSecco`    Fissure, Guillotine, Horn Drill, Sheer Cold
 *   danno fisso  Sonic Boom, Dragon Rage, Seismic Toss, Night Shade
 *
 * @param {string} mossa la chiave in `moves.json`
 * @param {object|undefined} dati la sua voce, o `undefined` se non c'è
 */
export function mossaEntraNelCalcolo(mossa, dati) {
  if (!dati) return false
  return Boolean(dati.power)
    // Dononaturale ha `power: 0` nei dati e la potenza vera nella tabella
    // delle bacche. Senza questa riga uscirebbe di qui, e il `return` a zero
    // di chi non ha bacca non sarebbe nemmeno raggiungibile.
    || mossa === 'natural gift'
    // Il Lancio ha `power: 0` nei dati e la potenza vera nello strumento.
    || mossa === 'fling'
    || haPotenzaDaiPuntiSalute(mossa)
    || haDannoDaiPuntiSalute(mossa)
    || haPotenzaAssunta(mossa)
    || haPotenzaDaPeso(mossa)
    || haPotenzaDaVelocita(mossa)
    || haPotenzaDaStadi(mossa)
    || dati.koSecco === true
    || haDannoFisso(mossa)
}

/**
 * ─── LE DUE LISTE DEI COPIATORI ─────────────────────────────────────────────
 *
 * Trascritte da `checkTrace` (`damage_MASTER.js:387`) e da `checkNeutralGas`
 * (`:403`). Sono le abilita' che Trace non puo' copiare e quelle che
 * Neutralizing Gas non puo' spegnere.
 *
 * Le due liste NON coincidono, ed e' la cosa da non dedurre. Contate:
 *
 *   undici stanno solo fra le non copiabili — Commander, Flower Gift,
 *   Forecast, Illusion, Imposter, Power of Alchemy, Protosynthesis, Quark
 *   Drive, Receiver, Trace, Wonder Guard: Trace non le copia, Neutralizing
 *   Gas le spegne;
 *
 *   due stanno solo fra le non spegnibili — Power Construct e Tera Shift:
 *   Neutralizing Gas non le spegne, e Trace le copierebbe.
 *
 * Trascritte separatamente proprio per questo: dedurre l'una dall'altra
 * sbaglierebbe tredici voci su ventiquattro.
 *
 * I rami del riferimento per `gen <= 4` non sono qui: giriamo a `gen = 10`.
 *
 * L'`Ability Shield` che il riferimento controlla in tutt'e due le funzioni
 * non e' fra i nostri strumenti, quindi la sua condizione non ha oggi niente
 * su cui essere vera. Resta scritta nei commenti del motore.
 */
export const ABILITA_NON_COPIABILI = new Set([
  'as-one',
  'battle-bond',
  'comatose',
  'commander',
  'disguise',
  'flower-gift',
  'forecast',
  'gulp-missile',
  'ice-face',
  'illusion',
  'imposter',
  'multitype',
  'power-of-alchemy',
  'protosynthesis',
  'quark-drive',
  'receiver',
  'rks-system',
  'schooling',
  'shields-down',
  'stance-change',
  'trace',
  'wonder-guard',
  'zen-mode',
  'zero-to-hero',
])

export const ABILITA_NON_SPEGNIBILI = new Set([
  'as-one',
  'battle-bond',
  'comatose',
  'disguise',
  'gulp-missile',
  'ice-face',
  'multitype',
  'power-construct',
  'rks-system',
  'schooling',
  'shields-down',
  'stance-change',
  'tera-shift',
  'zen-mode',
  'zero-to-hero',
])

/**
 * ─── GLI STATI ──────────────────────────────────────────────────────────────
 *
 * Sono sei, e sono quelli che il riferimento sa nominare: `Healthy`, `Burned`,
 * `Paralyzed`, `Poisoned`, `Badly Poisoned`, `Asleep`.
 *
 * Congelato NON c'e'. Cercato in tutto `vendor/ncp/`: la stringa `Frozen` non
 * compare da nessuna parte. Metterlo nel menu' vorrebbe dire offrire una scelta
 * che non cambia un numero — e Simone ha confermato che nel gioco non esiste
 * piu'. `Drowsy` c'e', ma solo dentro un ramo `gen == 9.5` che non ci riguarda.
 *
 * L'ordine e' quello del menu': prima «sano», poi i cinque in ordine di quanto
 * spesso si vedono in doppi.
 */
export const STATI = ['healthy', 'burned', 'paralyzed', 'poisoned', 'badly-poisoned', 'asleep']

/** Vero per i due avvelenamenti, che il riferimento tratta quasi sempre insieme. */
export const STATI_VELENO = new Set(['poisoned', 'badly-poisoned'])

/**
 * ─── LE MOSSE CHE LO STATO RADDOPPIA ────────────────────────────────────────
 *
 * Trascritte dal `switch` di `calcBasePower` (`damage_MASTER.js:1405-1419`) e
 * dal punto u di `calcBPMods` (`:1770-1772`). Ognuna guarda uno stato diverso,
 * e su un lato diverso — ed e' il motivo per cui sono quattro insiemi e non
 * uno: Facade legge lo stato di CHI ATTACCA, le altre quello di CHI SUBISCE.
 *
 * Hex e Infernal Parade raddoppiano su QUALUNQUE stato; Venoshock e Barb
 * Barrage sul veleno; Smelling Salts sulla paralisi; Wake-Up Slap sul sonno.
 *
 * Facade raddoppia su bruciatura, paralisi o veleno — NON sul sonno. E non e'
 * una svista: nel riferimento la lista e' scritta per esteso
 * (`["Burned", "Paralyzed", "Poisoned", "Badly Poisoned"]`), e «Asleep» non
 * c'e'.
 */
export const MOSSE_X2_STATO_QUALUNQUE = new Set(['hex', 'infernal parade'])
export const MOSSE_X2_VELENO          = new Set(['venoshock', 'barb barrage'])
export const MOSSE_X2_PARALISI        = new Set(['smelling salts'])
export const MOSSE_X2_SONNO           = new Set(['wake-up slap'])
export const STATI_CHE_ACCENDONO_FACADE = new Set(['burned', 'paralyzed', 'poisoned', 'badly-poisoned'])

/**
 * Le mosse che ignorano il dimezzamento da bruciatura (`move.ignoresBurn`).
 *
 * Nel vendor ce n'e' UNA: Facade (`move_data.js:3415`). Cercato `ignoresBurn`
 * in tutti i file — compare li' e nella condizione che la legge, e basta.
 * L'insieme esiste lo stesso perche' e' un insieme nel riferimento, e perche'
 * un giorno potrebbe averne due.
 */
export const MOSSE_CHE_IGNORANO_BRUCIATURA = new Set(['facade'])

/**
 * ─── LA FAMIGLIA DEL METEO ──────────────────────────────────────────────────
 *
 * Sei nomi canonici, quattro famiglie: il Sole Estremo È sole e la Pioggia
 * Intensa È pioggia, per quasi tutto quello che le guarda. Il motore lo dice
 * gia' con due variabili scritte a mano (`calcEngine.js:478` e `:493`):
 *
 *     const isSole    = meteo === 'sun'  || isSoleEstremo
 *     const isPioggia = meteo === 'rain' || isPioggiaEstrema
 *
 * Quella somma serviva ora anche al fine turno — Copripioggia sotto la
 * Pioggia Intensa recupera, Solarpotere sotto Terrenopalude perde PS — e
 * scriverla una terza volta era la forma di difetto che questo file esiste
 * per non ripetere (vedi la nota di `normalizzaMeteo`).
 *
 * ─── DOVE LA DISTINZIONE INVECE CONTA ──────────────────────────────────────
 *
 * Non ovunque: Orichalcum Pulse vuole il sole NORMALE, e il riferimento lo
 * scrive con l'uguale (`damage_MASTER.js:1970`) dove Solar Power due righe
 * sopra scrive `indexOf("Sun") > -1`. Chi ha bisogno di quella differenza
 * legge `normalizzaMeteo`, non questa: la famiglia e' una semplificazione
 * dichiarata, non l'unico modo di leggere il meteo.
 */
const FAMIGLIA_DI = Object.freeze({
  'sun': 'sun',
  'harsh sunshine': 'sun',
  'rain': 'rain',
  'heavy rain': 'rain',
  'sand': 'sand',
  'snow': 'snow',
})

/**
 * La famiglia di un meteo: `sun`, `rain`, `sand`, `snow`, oppure `null`.
 *
 * @param {string|null|undefined} meteo — anche in forma non canonica
 * @returns {string|null}
 */
export function famigliaMeteo(meteo) {
  return FAMIGLIA_DI[normalizzaMeteo(meteo)] ?? null
}

/**
 * ─── IL DANNO CHE LO STATO TOGLIE A FINE TURNO ──────────────────────────────
 *
 * ─── QUI L'ORACOLO NON ARRIVA ──────────────────────────────────────────────
 *
 * Il riferimento calcola UN colpo e il fine turno non lo guarda: e' la stessa
 * situazione delle cinque abilita' di `fineTurno` e di Rock Head. Queste tre
 * righe sono una decisione, registrata in `divergenzeAggiudicate.test.js`.
 *
 * ─── LE TRE VOCI, E LE TRE CHE NON CI SONO ─────────────────────────────────
 *
 * Bruciatura 1/16, veleno 1/8, iride 1/16 CRESCENTE — al turno n toglie
 * n/16 dei PS massimi, e non n volte 1/16: la divisione intera si fa una
 * volta sola, alla fine, e i due conti non danno lo stesso numero.
 *
 * Paralisi, sonno e «sano» non tolgono niente. Sono nella tabella lo stesso —
 * con `frazione: 0` — perche' un'assenza scritta e' una decisione e
 * un'assenza taciuta e' una dimenticanza: `stato.test.js` controlla che ogni
 * voce di `STATI` compaia qui.
 *
 * ─── E CHI LO DIMEZZA NON STA QUI ──────────────────────────────────────────
 *
 * Heatproof dimezza il danno da bruciatura, e quella riga sta in
 * `vociFineTurnoDaStato` insieme a Magicscudo e Velencura: questa tabella dice
 * quanto TOGLIE uno stato, non chi lo attenua. Tenere le due cose separate e'
 * quello che permette a `divergenzeAggiudicate.test.js` di controllare
 * l'elenco esatto di chi lo dimezza — oggi uno solo.
 */
export const DANNO_FINE_TURNO_PER_STATO = Object.freeze({
  'healthy':         { frazione: 0 },
  'burned':          { frazione: 16 },
  'paralyzed':       { frazione: 0 },
  'poisoned':        { frazione: 8 },
  'badly-poisoned':  { frazione: 16, crescente: true },
  'asleep':          { frazione: 0 },
})

/**
 * Il contatore dell'iride nel gioco si ferma a 15/16.
 *
 * `MAX_HITS` e' 9, quindi questo tetto non si tocca mai: e' scritto perche' la
 * formula sia giusta e non perche' serva. Se un giorno la ricerca del KO
 * salisse sopra i quindici turni, sarebbe gia' a posto.
 */
export const TETTO_IRIDE = 15

/**
 * ─── GLI ORBI, E IL `switch` SENZA `break` DA CUI VENGONO ──────────────────
 *
 * `getItemDualTypeBoost` (`item_data.js:567`) è un `switch` di sette casi che
 * NON HA NESSUN `break`. Ogni caso è
 *
 *     case 'Adamant Orb':
 *         if (species === 'Dialga') return 'Steel Dragon';
 *
 * cioè: se la specie non corrisponde, l'esecuzione CADE nel caso successivo e
 * ne prova la condizione. Non è una svista da correggere — è quello che il
 * riferimento calcola, e il confronto roll per roll lo conferma su tutte e
 * trentadue le combinazioni misurate.
 *
 * Cosa vuol dire in pratica: **un orbo vale per la sua specie e per tutte
 * quelle dei casi PIU' IN BASSO.** L'Orbo Bramoso addosso a Palkia dà il bonus
 * di Palkia (Acqua/Drago), non niente; addosso a Latios dà quello di Latios
 * (Drago/Psico). Al contrario non risale: il Grigiosfera su Palkia non fa
 * niente, perché il caso di Palkia sta sopra.
 *
 * La matrice misurata contro l'oracolo, con Dragopulsar (Drago, che compare in
 * tutte e quattro le coppie) — `<<` dove il bonus si accende:
 *
 *                     adamant  lustrous  griseous  soul dew
 *     dialga             <<
 *     palkia             <<       <<
 *     giratina           <<       <<        <<
 *     latias/latios      <<       <<        <<        <<
 *     dialga-origin      <<       <<        <<        <<
 *     palkia-origin      <<       <<        <<        <<
 *     giratina-origin    <<       <<        <<        <<
 *
 * È triangolare, ed è la firma esatta di un `switch` che cade.
 *
 * ─── PERCHE' UNA LISTA ORDINATA E NON UNA MAPPA ───────────────────────────
 *
 * Perché l'ORDINE è la meccanica. Una mappa `strumento → specie` direbbe la
 * cosa sbagliata e sembrerebbe più pulita: perderebbe esattamente la
 * triangolarità qui sopra.
 *
 * ─── I TRE CHE NON ABBIAMO, E CHE CI SERVONO LO STESSO ────────────────────
 *
 * `adamant crystal`, `lustrous globe` e `griseous core` non sono in
 * `items.json`, quindi nessuno può sceglierli. Stanno qui perché sono i casi
 * IN FONDO al `switch`, e ci si CADE DENTRO dai quattro che invece si possono
 * scegliere: senza le loro tre righe, il Grigiosfera su Giratina-Origin non
 * darebbe niente, mentre il riferimento gli dà Spettro/Drago. Non sono
 * completismo: sono la coda di una caduta che parte da uno strumento vero.
 */
export const STRUMENTI_DOPPIO_TIPO = Object.freeze([
  { strumento: 'adamant orb',     specie: ['dialga'],            tipi: [TYPES.STEEL, TYPES.DRAGON] },
  { strumento: 'lustrous orb',    specie: ['palkia'],            tipi: [TYPES.WATER, TYPES.DRAGON] },
  // Nona generazione: il riferimento chiede `Giratina` a gen ≥ 9 e
  // `Giratina-Origin` solo a gen ≤ 8 (`item_data.js:574`). Champions è gen 9,
  // quindi qui va la forma base — e la forma Origine la ripesca comunque
  // l'ultimo caso, cadendoci dentro.
  { strumento: 'griseous orb',    specie: ['giratina'],          tipi: [TYPES.GHOST, TYPES.DRAGON] },
  { strumento: 'soul dew',        specie: ['latias', 'latios'],  tipi: [TYPES.DRAGON, TYPES.PSYCHIC] },
  { strumento: 'adamant crystal', specie: ['dialga-origin'],     tipi: [TYPES.STEEL, TYPES.DRAGON] },
  { strumento: 'lustrous globe',  specie: ['palkia-origin'],     tipi: [TYPES.WATER, TYPES.DRAGON] },
  { strumento: 'griseous core',   specie: ['giratina-origin'],   tipi: [TYPES.GHOST, TYPES.DRAGON] },
])

/**
 * I due tipi potenziati da uno strumento addosso a una specie, o `null`.
 *
 * È il `switch` senza `break` scritto come si comporta: si entra al caso dello
 * strumento e si scende finché una specie corrisponde.
 *
 * @param {string} strumento chiave minuscola, già passata al vaglio di Klutz
 * @param {string} specie    slug del nostro dex
 * @returns {number[]|null}
 */
export function tipiDoppioStrumento(strumento, specie) {
  const partenza = STRUMENTI_DOPPIO_TIPO.findIndex(r => r.strumento === strumento)
  if (partenza === -1) return null
  for (let i = partenza; i < STRUMENTI_DOPPIO_TIPO.length; i++) {
    if (STRUMENTI_DOPPIO_TIPO[i].specie.includes(specie)) return STRUMENTI_DOPPIO_TIPO[i].tipi
  }
  return null
}

/**
 * ─── LE MOSSE CHE IL TIPO SE LO SCELGONO DA SOLE ───────────────────────────
 *
 * Trascritto da `damage_SV.js:131`, che chiama `checkAbilityTypeChange` — cioe'
 * le «-ate», Normalize e Liquid Voice — solo se la mossa NON e' in questo
 * elenco:
 *
 *     'Hidden Power', 'Weather Ball', 'Natural Gift', 'Judgement',
 *     'Techno Blast', 'Revelation Dance', 'Multi-Attack', 'Terrain Pulse'
 *
 * Hanno tutte la stessa forma: il tipo lo prendono da qualcos'altro — il
 * meteo, la bacca, la lastra, il terreno, la memoria. Pixilate su una di
 * queste non fa niente, e non da' nemmeno il ×1,2.
 *
 * ─── PERCHE' L'ELENCO INTERO E NON SOLO LE DUE CHE ABBIAMO ─────────────────
 *
 * Perche' nel riferimento e' una riga sola. Tre delle otto — Giudizio,
 * Tecnobotto, Danzarivelo — non sono in `moves.json`, e una quarta, Poterotipo,
 * non ha ancora una meccanica da noi: tenerne meta' vorrebbe dire che il giorno
 * che una di quelle entra, il difetto rinasce senza che nessuno se ne accorga.
 *
 * `multi-attack` e `terrain pulse` invece ci sono gia', e da oggi sono protette
 * anche loro.
 */
export const MOSSE_CON_TIPO_PROPRIO = new Set([
  'hidden power',
  'weather ball',
  'natural gift',
  'judgement',
  'techno blast',
  'revelation dance',
  'multi-attack',
  'terrain pulse',
])

/**
 * ─── LANCIO: LA POTENZA DIPENDE DALLO STRUMENTO ────────────────────────────
 *
 * Trascritta da `getFlingPower` (`vendor/ncp/item_data.js:631`), che NON e' una
 * tabella: e' una catena di undici ternari annidati, e **l'ordine e' la
 * meccanica**. Due cose lo dimostrano, e nessuna delle due si dedurrebbe da un
 * elenco piatto:
 *
 *   L'EVOLCONDENSA COMPARE DUE VOLTE, con due valori diversi — 80 al quarto
 *   livello e 40 al nono. Vince il primo, quindi vale 80 e la riga dei 40 e'
 *   morta. Misurato contro l'oracolo: 120-122, cioe' 80. Va trascritta com'e',
 *   non «corretta».
 *
 *   DUE REGOLE VALGONO PER FAMIGLIA, non per nome: qualunque cosa contenga
 *   «Plate» fa 90, qualunque «Memory» fa 50. Sono la ragione per cui gli
 *   strumenti che prendono un valore non di ripiego sono 86 dei nostri 320 e
 *   non i 53 nominati: diciassette Tavole e diciassette Memorie entrano dalla
 *   famiglia, non dall'elenco.
 *
 * ─── E UNA ASIMMETRIA CHE SEMBRA UN REFUSO E NON LO E' ─────────────────────
 *
 * Orbo Adamante e Orbo Bramoso stanno nei 60; il Grigiosfera NO, e cade sul
 * ripiego di 10. Misurato: 16 danni contro i 90 degli altri due. Si trascrive.
 *
 * ─── IL PRIMO RAMO DEL RIFERIMENTO NON E' QUI ──────────────────────────────
 *
 *     isInt = parseInt(item); return isNaN(isInt) ? (...) : isInt;
 *
 * E' il trucco di Goffaggine in quarta generazione, dove `checkKlutz` scrive la
 * potenza dentro il nome dello strumento. A gen 10 `checkKlutz` scrive `"Klutz"`
 * e basta, quindi quel ramo non si accende mai.
 *
 * ─── PERCHE' CERTI NOMI COMPAIONO IN DUE GRAFIE ───────────────────────────
 *
 * Perche' le NOSTRE chiavi non sono coerenti fra loro: `items.json` scrive
 * `black belt` e `poison barb` con lo spazio, ma `blackglasses`,
 * `deepseatooth`, `deepseascale`, `nevermeltice` e `twistedspoon` senza.
 *
 * Scritti nella sola forma del riferimento, quei cinque non si sarebbero mai
 * trovati e avrebbero preso il ripiego di 10 in silenzio. Non e' un'ipotesi:
 * e' successo, e l'ha visto il caso che prova TUTTI e 320 gli strumenti contro
 * l'oracolo — cinque divergenze, tutte di questa forma. Un caso su una manciata
 * di strumenti scelti a mano non li avrebbe presi.
 *
 * Ci sono tutt'e due le grafie invece di una sola perche' normalizzare
 * `items.json` e' un'altra sessione, e finche' non succede la chiave vera e'
 * quella senza spazi.
 *
 * @param {string} chiaveStrumento chiave minuscola, gia' passata per Klutz
 * @returns {number} la potenza base del Lancio
 */
export function potenzaLancio(chiaveStrumento) {
  const s = String(chiaveStrumento || '')
  if (s === 'iron ball' || s === 'big nugget') return 130
  if (s === 'hard stone' || s === 'room service') return 100
  if (s.includes('plate') || ['deep sea tooth', 'deepseatooth', 'thick club', 'grip claw'].includes(s)) return 90
  // L'Evolcondensa, e vince QUI. La riga dei 40 piu' sotto non la raggiunge mai.
  if (s === 'eviolite' || ['assault vest', 'weakness policy', 'blunder policy',
    'heavy-duty boots', 'quick claw', 'razor claw', 'safety goggles'].includes(s)) return 80
  if (['poison barb', 'dragon fang', 'power anklet', 'power band', 'power belt',
    'power bracer', 'power lens', 'power weight', 'burn drive', 'chill drive',
    'douse drive', 'shock drive'].includes(s)) return 70
  if (['adamant orb', 'lustrous orb', 'macho brace', 'leek', 'rocky helmet',
    'utility umbrella', 'terrain extender', 'damp rock', 'heat rock'].includes(s)) return 60
  if (s.includes('memory') || ['sharp beak', 'eject pack'].includes(s)) return 50
  // `eviolite` e' scritta qui nel riferimento e non ci si arriva mai. Resta,
  // perche' toglierla nasconderebbe che il riferimento la nomina due volte.
  if (['eviolite', 'icy rock', 'lucky punch'].includes(s)) return 40
  if (['black belt', 'black sludge', 'black glasses', 'blackglasses', 'charcoal',
    'deep sea scale', 'deepseascale',
    'flame orb', "king's rock", 'life orb', 'light ball', 'magnet', 'metal coat',
    'miracle seed', 'mystic water', 'never-melt ice', 'nevermeltice', 'razor fang', 'soul dew',
    'spell tag', 'toxic orb', 'twisted spoon', 'twistedspoon', 'absorb bulb', 'adrenaline orb',
    'berry juice', 'binding band', 'eject button', 'float stone', 'light clay',
    'luminous moss', 'metronome', 'protective pads', 'shell bell', 'throat spray',
    'covert cloak', 'loaded dice', 'ability shield', 'booster energy',
    'clear amulet', 'punching glove', 'big nugget'].includes(s)) return 30
  return 10
}

/**
 * ─── E CERTI STRUMENTI NON SI LANCIANO AFFATTO ─────────────────────────────
 *
 * Trascritta da `cantFlingItem` (`item_data.js:1021`), che il registro
 * riassumeva come «una guardia». Sono undici condizioni, e una riguarda
 * il DIFENSORE.
 *
 * Qui ce ne sono nove; le due che mancano sono nel motore perche' hanno
 * bisogno di cose che questa funzione non ha: l'annullamento di Goffaggine
 * (che arriva gia' fatto nella chiave) e le Megapietre, che il motore sa gia'
 * riconoscere con `isStrumentoInamovibile` — lo stesso predicato di `canMega`,
 * eccezione della Floette Eterna compresa.
 *
 * ─── UNA CONDIZIONE CHE NON PUO' MAI SCATTARE, MISURATA ────────────────────
 *
 *     atItem.indexOf(" ium Z") !== -1
 *
 * Cerca uno SPAZIO prima di «ium Z», e nessun cristallo Z ce l'ha:
 * `'Normalium Z'.indexOf(' ium Z')` fa -1, mentre senza spazio farebbe 6. Nel
 * gioco i cristalli Z non si possono lanciare; nel riferimento si puo'.
 * L'oracolo lo conferma: Normalium Z fa 16 danni, Normal Gem zero.
 *
 * E' scritta con lo spazio, com'e' la', ed e' la stessa scelta dell'Evolcondensa
 * doppia: si segue l'oracolo, non la wiki. Il giorno che il riferimento
 * corregge il refuso, il caso in `lancio.test.js` diventa rosso e ce ne
 * accorgiamo.
 *
 * @param {string} chiaveStrumento chiave minuscola, gia' passata per Klutz
 * @param {string} specie          slug di chi lancia
 * @param {boolean} difensoreBloccaBacche  As One o Unnerve dall'altra parte
 */
export function nonSiPuoLanciare(chiaveStrumento, specie, difensoreBloccaBacche) {
  const s = String(chiaveStrumento || '')
  if (s === '') return true
  if (s.includes(' gem')) return true
  // Trascritta con lo spazio. Non scatta mai: vedi sopra.
  if (s.includes(' ium z')) return true
  if (['red orb', 'blue orb', 'rusted sword', 'rusted shield'].includes(s)) return true
  if (specie === 'giratina-origin' && s === 'griseous orb') return true
  if (specie === 'arceus' && s.includes(' plate')) return true
  if (specie === 'genesect' && s.includes(' drive')) return true
  if (specie === 'silvally' && s.includes(' memory')) return true
  if (difensoreBloccaBacche && s.includes(' berry')) return true
  return false
}
