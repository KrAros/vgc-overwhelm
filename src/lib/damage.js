// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * src/lib/damage.js
 *
 * Libreria di base per i calcoli danno end-of-turn e KO chance.
 * Fonte di verità unica — importata da ReportPanel e smogonString.
 *
 * Nessuna dipendenza React, nessun side effect.
 */

import { TYPES } from '../data/typeChart'
import {
  MAX_HITS, normalizzaMeteo, famigliaMeteo, STATI_VELENO,
  DANNO_FINE_TURNO_PER_STATO, TETTO_IRIDE,
} from './rules.js'
import { normalizeAbilityKey, ABILITY_EFFECTS } from '../data/abilityEffects.js'

// ── Costanti ──────────────────────────────────────────────────────────────────

/**
 * Numero massimo di colpi considerato nella ricerca dell'NHKO.
 * Era 6 quando la KO chance costava 16^n: oltre quel numero il browser si
 * bloccava. Con la programmazione dinamica nove colpi costano 0,1 ms, e nove
 * è anche il tetto che usa il calculator di Smogon.
 *
 * Dalla sessione F-1 la simulazione della Sitrus Berry vive qui e usa lo stesso
 * tetto: prima stava in ReportPanel.jsx con un 6 scritto a mano, e il pannello
 * poteva dire «7HKO» nel badge e «nessun KO in 6 turni» nella riga sotto.
 */
// Ri-esportata per compatibilità: la definizione sta in `lib/rules.js` dalla
// sessione C, insieme alle altre regole di gioco. I chiamanti storici
// (`utils/smogonString.js`, i test) continuano a importarla da qui.
export { MAX_HITS }

/**
 * Sotto questa probabilità un KO viene considerato inesistente.
 * Serve a due cose: scartare il rumore in virgola mobile e non annunciare
 * un "0,004% chance to 4HKO" che non interessa a nessuno.
 */
const SOGLIA_KO = 0.0001

/** Sopra questa probabilità un KO viene considerato garantito. */
const SOGLIA_GARANTITO = 0.9999

// ── Immunità sabbia ───────────────────────────────────────────────────────────

const SAND_IMMUNE_TYPES = new Set([TYPES.ROCK, TYPES.STEEL, TYPES.GROUND])

/**
 * ─── CHIAVI COL TRATTINO, CONFRONTO NORMALIZZATO ───────────────────────────
 *
 * Erano scritte con lo SPAZIO e confrontate con un semplice `toLowerCase()`.
 * Sembrava funzionare perche' `pokemon.json` scriveva alcune abilita' con lo
 * spazio — ma solo alcune: 300 riferimenti su 1389. Per tutte le altre specie
 * l'immunita' alla sabbia non scattava, e nessuno lo notava perche' i tipi
 * Roccia, Acciaio e Terra sono immuni comunque e coprivano i casi piu' ovvi.
 *
 * Misurato: delle cinque abilita' qui sotto, quattro rispondevano solo nella
 * grafia con lo spazio. `overcoat` funzionava per caso, essendo una parola
 * sola.
 *
 * Normalizzando `pokemon.json` a una grafia sola questa tabella sarebbe
 * passata da meta' rotta a rotta del tutto. Ora usa la stessa normalizzazione
 * del resto del progetto, come gia' fa `speedOrder.js`.
 */
const SAND_IMMUNE_ABILITIES = new Set([
  'sand-force', 'sand-rush', 'sand-veil', 'magic-guard', 'overcoat',
])

/**
 * Restituisce true se il difensore è immune al danno da tempesta di sabbia.
 * @param {number[]} defTypes  — array di indici tipo dal pokemonData
 * @param {string}   ability   — abilità del difensore (slug lowercase)
 * @param {string}   item      — item del difensore (slug lowercase)
 */
export function isSandImmune(defTypes = [], ability = '', item = '') {
  return (
    defTypes.some(t => SAND_IMMUNE_TYPES.has(t)) ||
    SAND_IMMUNE_ABILITIES.has(normalizeAbilityKey(ability)) ||
    item.toLowerCase() === 'safety goggles'
  )
}

// ── EOT (End of Turn) ─────────────────────────────────────────────────────────

/**
 * ─── LE CINQUE ABILITA' CHE MUOVONO I PS A FINE TURNO ───────────────────────
 *
 * Corpogelo, Copripioggia, Solarpotere, Pellearsa e Velencura. Le frazioni
 * stanno in `ABILITY_EFFECTS`, sotto `fineTurno`, insieme alla nota che dice
 * perche' sono una decisione e non una trascrizione: il riferimento il fine
 * turno non lo calcola affatto.
 *
 * ─── L'UTILITY UMBRELLA ────────────────────────────────────────────────────
 *
 * Ripara da sole e pioggia, e quindi spegne Copripioggia, Solarpotere e le
 * due meta' di Pellearsa. NON spegne Corpogelo: la neve non e' nessuno dei
 * due. E' lo stesso ombrello che il motore controlla gia' su Solar Power e su
 * Flower Gift (`calcEngine.js:1050` e `:1063`), letto qui con la stessa
 * grafia.
 *
 * ─── LE DUE CHIAVI CHE QUESTA FUNZIONE CAPISCE ─────────────────────────────
 *
 * `meteo` e' una FAMIGLIA (`sun`, `rain`, `sand`, `snow`), non un nome
 * canonico: Copripioggia recupera anche sotto la Pioggia Intensa. `stato` per
 * ora vale solo `veleno`, cioe' i due avvelenamenti insieme. Una voce che
 * nominasse qualcos'altro resterebbe spenta in silenzio, ed e' il motivo per
 * cui `fineTurno.test.js` controlla che ogni voce dichiarata usi una chiave
 * che sta qui dentro.
 *
 * @param {string} abilita — abilità del difensore
 * @param {string} item    — strumento del difensore
 * @param {number} defHP   — PS massimi
 * @param {string} meteo   — meteo attivo, anche in forma non canonica
 * @param {string} stato   — stato del difensore (`STATI` in `lib/rules.js`)
 * @returns {{chiave: string, hp: number, tipo: string, abilita: boolean}[]}
 */
export function vociFineTurnoAbilita(abilita, item, defHP, meteo, stato) {
  const chiave = normalizeAbilityKey(abilita || '')
  const dichiarate = ABILITY_EFFECTS[chiave]?.fineTurno
  if (!dichiarate) return []

  const famiglia = famigliaMeteo(meteo)
  const conOmbrello = (item || '').toLowerCase() === 'utility umbrella'

  return dichiarate
    .filter((v) => {
      if (v.meteo) {
        if (v.meteo !== famiglia) return false
        return !(conOmbrello && (v.meteo === 'sun' || v.meteo === 'rain'))
      }
      if (v.stato === 'veleno') return STATI_VELENO.has(stato)
      return false
    })
    .map((v) => ({
      chiave,
      // Stessa divisione intera di sabbia e Avanzi, che sono qui accanto da
      // sempre: nel gioco il minimo e' 1 PS, e con `Math.floor` un Pokemon da
      // meno di 16 PS massimi non prenderebbe niente. Non ne esistono in
      // Champions, e inventare un `Math.max(1, ...)` qui e non sulle due righe
      // di sopra vorrebbe dire tre arrotondamenti diversi nella stessa somma.
      hp: v.segno * Math.floor(defHP / v.frazione),
      tipo: v.meteo ? 'meteo' : 'stato',
      // Serve a chi disegna, per scegliere l'icona: il sole, la pioggia, la
      // neve. Le voci di stato non ce l'hanno.
      meteo: v.meteo ?? null,
      abilita: true,
    }))
}

/**
 * ─── IL DANNO CHE LO STATO TOGLIE, E CHI LO SPEGNE ──────────────────────────
 *
 * Bruciatura, veleno e iride. Le frazioni stanno in
 * `DANNO_FINE_TURNO_PER_STATO` (`lib/rules.js`), insieme alla nota che dice
 * perche' sono una decisione e non una trascrizione.
 *
 * ─── DUE ABILITA' LO SPENGONO, PER DUE RAGIONI DIVERSE ─────────────────────
 *
 * Magicscudo lo toglie tutto: e' la terza meta' della stessa abilita' — la
 * sabbia e il contraccolpo sono le altre due, e stanno in altri due posti.
 *
 * Velencura toglie solo quello da veleno, e non perche' «resiste»: al suo
 * posto CURA. Senza `annullaDannoDaVeleno` un Gliscor avvelenato prenderebbe
 * -1/8 e +1/8 nello stesso turno, cioe' zero, e la sua abilita' non si
 * vedrebbe affatto.
 *
 * ─── L'IRIDE NON E' UN NUMERO, E' UNA SUCCESSIONE ──────────────────────────
 *
 * Al turno n toglie n/16 dei PS massimi. La voce che questa funzione torna
 * porta il valore del PRIMO turno — quello che il pannello disegna, perche' la
 * catena dei PS e' di un turno solo — e il marchio `crescente`, che dice a
 * `eotAlTurno` di ricalcolarlo.
 *
 * `Math.floor(defHP * turno / 16)` e non `turno` volte `Math.floor(defHP/16)`:
 * la divisione intera si fa una volta sola, alla fine. Su 185 PS al terzo
 * turno sono 34 contro 33.
 *
 * @param {string} stato    — uno di `STATI` in `lib/rules.js`
 * @param {string} abilita  — abilità del difensore
 * @param {number} defHP    — PS massimi
 * @param {number} [turno=1]
 * @returns {{chiave: string, hp: number, tipo: string, crescente: boolean}[]}
 */
export function vociFineTurnoDaStato(stato, abilita, defHP, turno = 1) {
  const regola = DANNO_FINE_TURNO_PER_STATO[stato]
  if (!regola || regola.frazione === 0) return []

  const effetto = ABILITY_EFFECTS[normalizeAbilityKey(abilita || '')]
  if (effetto?.annullaDannoDaStato) return []
  if (effetto?.annullaDannoDaVeleno && STATI_VELENO.has(stato)) return []

  const passi = regola.crescente ? Math.min(turno, TETTO_IRIDE) : 1
  const pieno = Math.floor(defHP * passi / regola.frazione)

  // ─── HEATPROOF DIMEZZA LA BRUCIATURA ────────────────────────────────────
  //
  // La sua descrizione lo dice da sempre — «dimezza il danno subito dalle
  // mosse Fuoco E dalla bruciatura» — e finora ne era implementata una meta'
  // sola. Nessun presidio poteva vederlo: `descrizioniSilenziose` scarta
  // un'abilita' appena ha UN campo, ed e' il suo punto cieco dichiarato.
  //
  // Solo la bruciatura: sul veleno non c'entra niente, e questa condizione lo
  // dice esplicitamente invece di appoggiarsi al fatto che chi ha Heatproof
  // non sara' mai avvelenato — che non e' vero.
  //
  // La divisione intera si fa in fondo, sul numero gia' calcolato: e' la
  // stessa convenzione di sabbia e Avanzi, e a 185 PS fa 5 invece di 5,5.
  const dimezza = stato === 'burned' && effetto?.dimezzaBruciatura === true

  return [{
    chiave: stato,
    hp: -(dimezza ? Math.floor(pieno / 2) : pieno),
    tipo: 'stato',
    crescente: regola.crescente === true,
    abilita: false,
  }]
}

/**
 * Calcola tutti gli effetti fine turno rilevanti per un difensore.
 *
 * ─── PERCHE' TORNA ANCHE UNA LISTA ─────────────────────────────────────────
 *
 * Fino a ieri le voci erano due — sabbia e Avanzi — e i tre posti che le
 * mostrano le scrivevano a mano: il ReportPanel due volte (la barra del turno
 * e la catena dei PS) e `smogonString` una terza. Tre copie della stessa
 * somma, che con cinque voci in piu' sarebbero diventate tre elenchi liberi di
 * divergere — la forma di difetto che questo progetto ha gia' chiuso sui
 * sinonimi del meteo e sulle levette.
 *
 * `voci` e' quella somma, in ordine di turno, con il segno gia' dentro:
 * `eotNet` non e' altro che la sua somma. Chi disegna sceglie l'icona e il
 * nome, non decide piu' chi c'e'.
 *
 * ─── L'ORDINE ──────────────────────────────────────────────────────────────
 *
 * Meteo, poi strumento, poi stato: la sabbia e le abilita' che il meteo accende
 * stanno nello stesso passo del gioco, gli Avanzi vengono dopo, e il veleno —
 * cioe' Velencura — dopo ancora.
 *
 * @param {object} def      — slot difensore dallo store { item, ability, status }
 * @param {number} defHP    — HP massimi del difensore (da result.defHP)
 * @param {string} weather  — meteo attivo (slug lowercase)
 * @param {number[]} defTypes — tipi del difensore (indici numerici)
 * @returns {{
 *   isSand: boolean,
 *   sandImmune: boolean,
 *   sandDmgHP: number,
 *   leftoversHP: number,
 *   sitrusBerryHP: number,
 *   voci: {chiave: string, hp: number}[],
 *   eotNet: number,
 * }}
 */
export function calcEOT(def, defHP, weather, defTypes = []) {
  // Un solo nome per un solo meteo. Prima qui c'era `w === 'sand' || w ===
  // 'sandstorm'`, cioè la terza delle quattro liste di sinonimi sparse per il
  // progetto — e ognuna ne conosceva un pezzo diverso.
  const isSand = normalizzaMeteo(weather) === 'sand'
  const sandImmune = isSandImmune(defTypes, def.ability || '', def.item || '')
  const sandDmgHP = isSand && !sandImmune ? Math.floor(defHP / 16) : 0
  const leftoversHP = (def.item || '').toLowerCase() === 'leftovers'
    ? Math.floor(defHP / 16)
    : 0
  const sitrusBerryHP = (def.item || '').toLowerCase() === 'sitrus berry'
    ? Math.floor(defHP / 4)
    : 0

  const daAbilita = vociFineTurnoAbilita(
    def.ability || '', def.item || '', defHP, weather, def.status || '')

  const daStato = vociFineTurnoDaStato(def.status || '', def.ability || '', defHP)

  const voci = []
  if (sandDmgHP > 0) voci.push({ chiave: 'sand', hp: -sandDmgHP, abilita: false })
  voci.push(...daAbilita.filter(v => v.tipo === 'meteo'))
  if (leftoversHP > 0) voci.push({ chiave: 'leftovers', hp: leftoversHP, abilita: false })
  voci.push(...daStato)
  voci.push(...daAbilita.filter(v => v.tipo === 'stato'))

  const eotNet = voci.reduce((somma, v) => somma + v.hp, 0)

  // ─── E POI C'E' L'IRIDE, CHE OGNI TURNO TOGLIE DI PIU' ──────────────────
  //
  // `eotNet` e' il turno UNO: e' quello che il pannello disegna nella catena
  // dei PS, che di turni ne mostra uno. Chi conta i turni al KO invece deve
  // sapere che al terzo turno il numero e' un altro, e per quello c'e' questa
  // funzione — che `koChanceCumulative` e `koChanceSitrus` accettano al posto
  // del numero.
  //
  // Per tutti gli altri e' lo stesso valore a ogni turno, ed e' la ragione per
  // cui le due DP accettano ANCHE un numero: la stragrande maggioranza delle
  // chiamate non ha niente di crescente, e obbligarle a costruire una
  // funzione sarebbe rumore.
  //
  // ─── LA FORMULA STA IN UN POSTO SOLO ────────────────────────────────────
  //
  // La prima stesura la riscriveva qui — `-Math.floor(defHP * turno / 16)` —
  // ed era la seconda copia di quella dentro `vociFineTurnoDaStato`. Se n'e'
  // accorta una rottura voluta: togliendo la crescita alla funzione, il
  // pannello continuava a crescere lo stesso e un test solo diventava rosso.
  // Due copie della stessa verita', e quella che nessuno guarda invecchia.
  //
  // Adesso le voci fisse si sommano da `voci`, e quella che cresce si
  // richiede alla funzione con il turno giusto.
  const eotAlTurno = (turno) => {
    const fisse = voci.filter(v => !v.crescente).reduce((somma, v) => somma + v.hp, 0)
    if (turno <= 1) return eotNet
    const crescenti = vociFineTurnoDaStato(def.status || '', def.ability || '', defHP, turno)
      .filter(v => v.crescente)
      .reduce((somma, v) => somma + v.hp, 0)
    return fisse + crescenti
  }

  return {
    isSand, sandImmune, sandDmgHP, leftoversHP, sitrusBerryHP,
    voci, eotNet, eotAlTurno,
  }
}

/**
 * ─── IL CONTRACCOLPO, E ROCK HEAD ───────────────────────────────────────────
 *
 * Vero se il contraccolpo di questa mossa va MOSTRATO, cioe' se l'abilita' di
 * chi attacca non lo annulla.
 *
 * ─── QUI L'ORACOLO NON ARRIVA ──────────────────────────────────────────────
 *
 * Il riferimento il contraccolpo non lo calcola affatto: `Rock Head` compare
 * in `vendor/ncp/ability_data.js` (un elenco di nomi) e in `pokedex.js` (i
 * dati delle specie), e mai in `damage_MASTER.js`. Il contraccolpo lo
 * mostriamo NOI.
 *
 * Quindi questa non e' una trascrizione: e' un'affermazione nostra sulle
 * regole del gioco, e nessun confronto roll per roll potra' mai dire se e'
 * giusta. Sta in `divergenzeAggiudicate.test.js` come decisione di Simone,
 * accanto alla potenza di Pound e allo scivolone di Supersweet Syrup.
 *
 * ─── LE DUE FAMIGLIE DI MOSSE, CHE NON SONO LA STESSA COSA ─────────────────
 *
 * Delle tredici mosse con `recoil` nei nostri dati, dieci sono di tipo
 * `damage` — il contraccolpo e' una frazione del danno inflitto — e tre di
 * tipo `maxhp`: Mind Blown, Chloroblast e Steel Beam, che costano meta' dei
 * PS massimi come PREZZO della mossa, non come contraccolpo.
 *
 * Rock Head copre le dieci e non le tre. Aggiudicato da Simone.
 *
 * @param {object|null} recoil   il campo `recoil` della mossa
 * @param {string} abilita       l'abilita' di chi attacca
 */
export function contraccolpoDaMostrare(recoil, abilita) {
  if (!recoil) return false
  if (recoil.type !== 'damage') return true
  return ABILITY_EFFECTS[normalizeAbilityKey(abilita)]?.annullaContraccolpo !== true
}

// ── KO Chance ─────────────────────────────────────────────────────────────────

/**
 * Il delta di fine turno del turno `turno`.
 *
 * Le due DP accettano `eotNet` come NUMERO o come FUNZIONE. Numero per tutti —
 * sabbia, Avanzi, le cinque abilita', la bruciatura, il veleno: tolgono o
 * danno lo stesso a ogni turno. Funzione per l'iride, che al turno n toglie
 * n/16 dei PS massimi, e la costruisce `calcEOT` (`eotAlTurno`).
 *
 * Sta qui, in una riga sola, perche' le due DP la leggano nello stesso modo:
 * sono due copie della stessa semantica del turno, e ogni volta che una delle
 * due ha imparato qualcosa da sola il pannello ha detto due numeri diversi.
 */
const passoEot = (eotNet, turno) =>
  typeof eotNet === 'function' ? eotNet(turno) : eotNet

/**
 * Probabilità cumulativa di KO, colpo per colpo.
 *
 * ─── COME FUNZIONA ────────────────────────────────────────────────────────
 * L'implementazione precedente era una ricorsione che apriva un ramo per ogni
 * roll a ogni colpo: 16^n percorsi. Con sei colpi sono 16,7 milioni di rami,
 * 253 ms di main thread bloccato; con sette, quattro secondi e mezzo.
 *
 * Il punto è che quei milioni di percorsi arrivano su pochissimi stati diversi:
 * quello che conta di un percorso non è la sequenza dei roll ma solo gli HP
 * rimasti alla fine. Quindi invece di seguire i percorsi teniamo una mappa
 * `HP rimasti → probabilità di trovarsi lì`, e a ogni colpo la trasformiamo
 * nella mappa del colpo successivo. Gli stati possibili sono al massimo quanti
 * gli HP del difensore (~200-400), quindi il costo diventa
 * `colpi × stati × roll` ≈ 30 mila operazioni invece di 16,7 milioni.
 *
 * È la stessa tecnica già usata da `_calcSitrusProb` in ReportPanel.jsx.
 *
 * ─── SEMANTICA DEL TURNO ──────────────────────────────────────────────────
 * Per ogni colpo, in quest'ordine:
 *   1. sottrai il roll → se gli HP scendono a 0 o sotto è KO, e il turno finisce lì
 *   2. applica l'EOT (Leftovers positivo, sabbia negativo) → se gli HP
 *      scendono a 0 o sotto è KO (la sabbia può chiudere il conto a fine turno)
 *   3. limita gli HP al massimo del difensore
 *
 * I punti 1 e 3 sono le due correzioni di questa sessione. Prima il KO veniva
 * controllato solo dopo l'ultimo colpo, quindi una sequenza che uccideva al
 * secondo colpo e poi "risaliva" con i Leftovers veniva contata come non-KO;
 * e la cura poteva portare gli HP sopra il massimo, rendendo il KO sempre più
 * difficile turno dopo turno.
 *
 * Con `eotNet ≤ 0` (nessun EOT, oppure sabbia) i risultati sono identici alla
 * vecchia implementazione: gli HP scendono e basta, quindi controllare il KO
 * in mezzo o solo alla fine è la stessa cosa. I numeri cambiano solo quando i
 * Leftovers superano l'eventuale danno da sabbia.
 *
 * ─── UN TURNO PUÒ CONTENERE PIÙ COLPI ─────────────────────────────────────
 * `colpiPerTurno` esiste per le mosse multi-colpo: Infestazione ne tira fino
 * a dieci in UN turno. La differenza con dieci turni non è un dettaglio, ed è
 * doppia:
 *
 *   · l'EOT si applica una volta per TURNO, non per colpo. Passare dieci
 *     colpi come dieci turni farebbe mangiare al difensore dieci volte gli
 *     Avanzi.
 *   · la domanda «fa KO?» riguarda il turno, non il singolo colpo.
 *
 * E soprattutto NON si può approssimare moltiplicando i roll: dieci tiri da
 * 10-13 danno un totale fra 100 e 130, ma quasi mai agli estremi — la somma
 * di dieci tiri indipendenti è molto più stretta di dieci volte un tiro solo.
 * La DP qui sotto la calcola esatta, perché convolve colpo per colpo.
 *
 * @param {number[]} rolls   — array dei 16 roll di danno di UN colpo
 * @param {number}   defHP   — HP del difensore all'inizio del calcolo
 * @param {number}   eotNet  — delta EOT per turno (+cura, -danno)
 * @param {number}   maxHits — quanti TURNI calcolare
 * @param {number}   colpiPerTurno — colpi della mossa in un turno (1 per quasi
 *                   tutte). L'EOT scatta dopo l'ultimo, non fra l'uno e l'altro.
 * @returns {number[]} array lungo `maxHits`: l'elemento in posizione `h - 1`
 *                     è la probabilità di aver fatto KO **entro** `h` turni.
 */
export function koChanceCumulative(rolls, defHP, eotNet = 0, maxHits = MAX_HITS, colpiPerTurno = 1, rollsFiglio = null) {
  const cumulativa = new Array(Math.max(maxHits, 0)).fill(0)
  if (!rolls || rolls.length === 0 || maxHits < 1) return cumulativa

  // I colpi del turno, uno per uno.
  //
  // Per una mossa multi-colpo sono N volte lo stesso tiro: Infestazione tira
  // dieci volte la stessa distribuzione. Per Parental Bond sono DUE tiri
  // DIVERSI — il secondo è a un quarto — e la differenza non si può
  // approssimare, perché la somma di due distribuzioni diverse non è due volte
  // una di loro.
  const tiriDelTurno = rollsFiglio
    ? [rolls, rollsFiglio]
    : new Array(Math.max(1, Math.floor(colpiPerTurno))).fill(rolls)

  // stati: HP rimasti → probabilità di trovarsi con quegli HP.
  // All'inizio siamo con certezza agli HP pieni.
  let stati = new Map([[defHP, 1]])
  let koTotale = 0

  for (let h = 0; h < maxHits; h++) {
    // ── I colpi del turno ──────────────────────────────────────────────────
    // Con un colpo solo questo ciclo gira una volta e il comportamento è
    // identico a prima, riga per riga.
    for (const tiri of tiriDelTurno) {
      const quotaRoll = 1 / tiri.length
      const dopoIlColpo = new Map()
      for (const [hp, prob] of stati) {
        const quota = prob * quotaRoll
        for (const roll of tiri) {
          const nuoviHP = hp - roll
          if (nuoviHP <= 0) { koTotale += quota; continue }  // KO dal colpo
          dopoIlColpo.set(nuoviHP, (dopoIlColpo.get(nuoviHP) || 0) + quota)
        }
      }
      stati = dopoIlColpo
      if (stati.size === 0) break
    }

    // ── L'EOT, una volta sola, a fine turno ────────────────────────────────
    const passo = passoEot(eotNet, h + 1)
    const prossimi = new Map()
    for (const [hp, prob] of stati) {
      let nuoviHP = hp + passo
      if (nuoviHP <= 0) { koTotale += prob; continue }       // KO dall'EOT
      if (nuoviHP > defHP) nuoviHP = defHP                   // la cura non supera il massimo
      prossimi.set(nuoviHP, (prossimi.get(nuoviHP) || 0) + prob)
    }

    cumulativa[h] = koTotale
    stati = prossimi

    // Nessuno stato sopravvissuto: il KO è certo, i colpi successivi non
    // cambiano più niente. Riempio il resto e esco.
    if (stati.size === 0) {
      for (let k = h + 1; k < maxHits; k++) cumulativa[k] = koTotale
      break
    }
  }

  return cumulativa
}

/**
 * Probabilità di fare KO entro `hits` colpi.
 *
 * Wrapper su `koChanceCumulative` per i casi in cui serve un numero solo.
 * Se ti servono più valori di `hits`, chiama direttamente `koChanceCumulative`
 * una volta sola invece di questa funzione in un ciclo: la DP calcola tutti i
 * colpi nella stessa passata.
 *
 * @param {number[]} rolls
 * @param {number}   defHP
 * @param {number}   eotNet
 * @param {number}   hits
 * @returns {number} probabilità in [0, 1]
 */
export function calcKOChance(rolls, defHP, eotNet, hits, colpiPerTurno = 1, rollsFiglio = null) {
  if (hits < 1) return 0
  return koChanceCumulative(rolls, defHP, eotNet, hits, colpiPerTurno, rollsFiglio)[hits - 1]
}

// ── Best NHKO ─────────────────────────────────────────────────────────────────

/**
 * Trova il miglior NHKO possibile con EOT: il primo numero di colpi la cui
 * probabilità di KO supera la soglia.
 *
 * Una sola passata di DP copre tutti i valori di `hits`, quindi non c'è più
 * il ciclo di chiamate che c'era prima.
 *
 * @param {number[]} rolls
 * @param {number}   defHP
 * @param {number}   eotNet
 * @param {object}   [opzioni]
 * @param {number}   [opzioni.minHits=1]        — da quanti colpi iniziare a
 *   guardare. La stringa Smogon passa 2 perché la chance di OHKO è mostrata
 *   altrove nel pannello.
 * @param {number}   [opzioni.maxHits=MAX_HITS] — tetto della ricerca.
 * @returns {{
 *   hits: number,
 *   chance: number,
 *   pct: number,
 *   guaranteed: boolean,
 * } | null}
 */
export function findBestNHKO(rolls, defHP, eotNet, { minHits = 1, maxHits = MAX_HITS, colpiPerTurno = 1, rollsFiglio = null } = {}) {
  return primoKO(koChanceCumulative(rolls, defHP, eotNet, maxHits, colpiPerTurno, rollsFiglio), { minHits, maxHits })
}

/**
 * La regola di lettura di una cumulativa: il primo numero di colpi la cui
 * probabilità supera la soglia.
 *
 * Estratta da `findBestNHKO` nella sessione F-1 perché ora ci sono DUE
 * distribuzioni — con e senza Sitrus Berry — e la cosa che non deve
 * divergere fra le due è proprio questa regola. Finché è una funzione sola,
 * non può.
 *
 * @param {number[]} cumulativa
 * @param {object} [opzioni]
 * @returns {{hits:number, chance:number, pct:number, guaranteed:boolean}|null}
 */
function primoKO(cumulativa, { minHits = 1, maxHits = MAX_HITS } = {}) {
  for (let hits = Math.max(minHits, 1); hits <= maxHits; hits++) {
    const chance = cumulativa[hits - 1]
    if (chance > SOGLIA_KO) {
      return {
        hits,
        chance,
        pct: Math.round(chance * 1000) / 10,
        guaranteed: chance >= SOGLIA_GARANTITO,
      }
    }
  }
  return null
}

// ── Sitrus Berry ──────────────────────────────────────────────────────────────

/**
 * La stessa DP di `koChanceCumulative`, ma con la Sitrus Berry nello stato.
 *
 * ─── PERCHÉ SERVE UNO STATO IN PIÙ ────────────────────────────────────────
 * La bacca si mangia una volta sola, quando gli HP scendono a metà o sotto.
 * Quindi «quanti HP mi restano» non basta più a descrivere un percorso: due
 * percorsi con gli stessi HP sono diversi se uno ha già consumato la bacca e
 * l'altro no. Lo stato diventa la coppia `(hp, bacca già usata)`.
 *
 * La coppia è codificata in un intero — `hp * 2 + usata` — invece che nella
 * stringa `"${hp},${usata}"` che c'era prima in ReportPanel: stessa cosa, ma
 * senza costruire e ri-analizzare centomila stringhe per calcolo.
 *
 * ─── L'ORDINE DENTRO IL TURNO ─────────────────────────────────────────────
 *   1. sottrai il roll → se scende a 0 o sotto è KO, e il turno finisce lì
 *   2. la bacca, se non è ancora stata usata e gli HP sono a metà o sotto
 *   3. l'EOT (Avanzi positivo, sabbia negativo) → può uccidere anche lui
 *   4. limita gli HP al massimo
 *
 * ─── LA SABBIA POTEVA UCCIDERE, MA NON NELLA NARRATIVA ────────────────────
 * Il punto 4 del piano segnalava un `Math.max(hp + eot, 1)` che impediva alla
 * sabbia di chiudere il conto. Stava nella parte deterministica di
 * `simulateSitrus` — quella che disegnava il turno per turno — e quella parte
 * non era renderizzata da nessun componente: `healTurns`, `midDmg` e `hko`
 * venivano restituiti e mai letti. Il difetto era reale nel codice e
 * invisibile a schermo. È stata rimossa invece che corretta: qui sotto,
 * nella parte che invece finisce davvero sullo schermo, quel clamp non c'è
 * mai stato e la sabbia uccide.
 *
 * @param {number[]} rolls
 * @param {number}   defHP
 * @param {object}   [opzioni]
 * @param {number}   [opzioni.eotNet=0]
 * @param {boolean}  [opzioni.conSitrus=true]
 * @param {number}   [opzioni.maxHits=MAX_HITS]
 * @param {number}   [opzioni.psIniziali=defHP] — da dove si parte; cura e soglia restano sul massimo
 * @returns {number[]} probabilità di aver fatto KO **entro** h colpi
 */
export function koChanceSitrus(rolls, defHP, { eotNet = 0, conSitrus = true, maxHits = MAX_HITS, colpiPerTurno = 1, rollsFiglio = null, psIniziali = defHP, tiriDelTurno: tiriDati = null } = {}) {
  const cumulativa = new Array(Math.max(maxHits, 0)).fill(0)
  if (!rolls || rolls.length === 0 || maxHits < 1) return cumulativa

  const cura   = Math.floor(defHP / 4)
  const soglia = Math.floor(defHP / 2)
  // Stessa costruzione di `koChanceCumulative`: N volte lo stesso tiro per una
  // mossa multi-colpo, due tiri diversi per Parental Bond.
  // `tiriDati`: colpi già in fila (il cumulativo, dove le mosse sono due).
  const tiriDelTurno = tiriDati ?? (rollsFiglio
    ? [rolls, rollsFiglio]
    : new Array(Math.max(1, Math.floor(colpiPerTurno))).fill(rolls))

  // chiave = hp * 2 + (bacca usata ? 1 : 0)
  let stati = new Map([[psIniziali * 2, 1]])
  let koTotale = 0

  for (let h = 0; h < maxHits; h++) {
    // ── I colpi del turno ──────────────────────────────────────────────────
    // La bacca si controlla DENTRO questo ciclo, non fuori: con una mossa
    // multi-colpo può attivarsi a metà mossa — è il terzo colpo di
    // Infestazione a portare sotto metà, e i sette dopo trovano già la cura
    // fatta. Metterla fuori vorrebbe dire farla scattare a mossa finita, cioè
    // dopo che il KO è già successo.
    for (const tiri of tiriDelTurno) {
      const quotaRoll = 1 / tiri.length
      const dopoIlColpo = new Map()
      for (const [stato, prob] of stati) {
        const hp    = stato >> 1
        const usata = (stato & 1) === 1
        const quota = prob * quotaRoll

        for (const roll of tiri) {
          let nuoviHP = hp - roll
          if (nuoviHP <= 0) { koTotale += quota; continue }

          let oraUsata = usata
          if (conSitrus && !usata && nuoviHP <= soglia) {
            nuoviHP = Math.min(nuoviHP + cura, defHP)
            oraUsata = true
          }

          const chiave = nuoviHP * 2 + (oraUsata ? 1 : 0)
          dopoIlColpo.set(chiave, (dopoIlColpo.get(chiave) || 0) + quota)
        }
      }
      stati = dopoIlColpo
      if (stati.size === 0) break
    }

    // ── L'EOT, una volta sola, a fine turno ────────────────────────────────
    const passo = passoEot(eotNet, h + 1)
    const prossimi = new Map()
    for (const [stato, prob] of stati) {
      const usata = (stato & 1) === 1
      let nuoviHP = (stato >> 1) + passo
      if (nuoviHP <= 0) { koTotale += prob; continue }
      if (nuoviHP > defHP) nuoviHP = defHP
      const chiave = nuoviHP * 2 + (usata ? 1 : 0)
      prossimi.set(chiave, (prossimi.get(chiave) || 0) + prob)
    }

    cumulativa[h] = koTotale
    stati = prossimi

    if (stati.size === 0) {
      for (let k = h + 1; k < maxHits; k++) cumulativa[k] = koTotale
      break
    }
  }

  return cumulativa
}

/**
 * Il miglior NHKO tenendo conto della Sitrus Berry.
 *
 * Stessa forma di ritorno e stessa regola di lettura di `findBestNHKO`: le due
 * funzioni differiscono solo per la distribuzione da cui leggono.
 *
 * ─── PRIMA RISPONDEVANO A DUE DOMANDE DIVERSE ─────────────────────────────
 * La versione in ReportPanel prendeva la probabilità di morire *esattamente* a
 * quel turno, mentre `findBestNHKO` prende quella di essere morto *entro* quel
 * turno. Nello stesso pannello, sulla stessa mossa, il badge diceva una cosa e
 * la riga sotto un'altra — e quella del Sitrus era sempre la più bassa delle
 * due, cioè sbagliava nella direzione che fa sopravvalutare la sopravvivenza.
 * Per un tool da torneo è la direzione peggiore in cui sbagliare.
 *
 * @param {number[]} rolls
 * @param {number}   defHP
 * @param {object}   [opzioni] — come `koChanceSitrus`, più `minHits`
 * @returns {{hits:number, chance:number, pct:number, guaranteed:boolean}|null}
 */
export function findBestNHKOSitrus(rolls, defHP, { eotNet = 0, conSitrus = true, minHits = 1, maxHits = MAX_HITS, colpiPerTurno = 1, rollsFiglio = null, psIniziali = defHP } = {}) {
  return primoKO(koChanceSitrus(rolls, defHP, { eotNet, conSitrus, maxHits, colpiPerTurno, rollsFiglio, psIniziali }), { minHits, maxHits })
}
/**
 * ═══ IL VERDETTO DI KO, IN TRE STATI ══════════════════════════════════════
 *
 * ─── IL DIFETTO CHE C'ERA GIÀ, A VITA PIENA ────────────────────────────────
 *
 * La matrice colorava una cella «KO» con `maxPct >= 100`, cioè «il tiro
 * MIGLIORE uccide». Quindi una mossa che fa 40–105% e una che ne fa 100–120%
 * avevano lo stesso colore: la prima uccide in un caso su sedici, la seconda
 * sempre.
 *
 * Non è un difetto nato coi punti salute — c'era già, e a vita piena. I punti
 * salute lo rendono solo più grosso: abbassando la soglia, quasi tutto
 * attraversa il 100% e il colore diventa rumore.
 *
 * ─── E IL CONFRONTO NON È PIÙ CON UNA PERCENTUALE ──────────────────────────
 *
 * La percentuale resta sul MASSIMO — è la decisione presa, e la ragione è la
 * matrice: il danno è una proprietà del colpo, e va confrontato fra celle
 * diverse. Il KO invece è una proprietà della situazione, e guarda quanti
 * punti salute restano.
 *
 * Quindi il confronto si fa sui punti, non sui per cento: `maxPct >= 100`
 * risponde alla domanda sbagliata appena `defPS` è diverso da `defHP`.
 *
 * ─── I TRE STATI, E PERCHÉ LA PROBABILITÀ NON SI STIMA ─────────────────────
 *
 *   `certo`      anche il tiro peggiore basta
 *   `possibile`  alcuni sì e altri no, con la probabilità esatta
 *   `no`         nemmeno il migliore
 *
 * I due estremi si decidono con `minDmg` e `maxDmg`, che sono già la somma
 * giusta per le mosse multi-colpo e per Parental Bond. Il numero in mezzo NO:
 * la somma di dieci tiri non è dieci volte un tiro, e `koChanceCumulative` la
 * convolve colpo per colpo. Si chiede a lei — e le si chiede un turno solo,
 * perché è quello che la cella mostra.
 *
 * @param {object|null} risultato   l'uscita di `calculateDamage`
 * @param {number} [psResidui]      i punti salute rimasti; se non dato, quelli
 *                                  del risultato, che a vita piena sono i massimi
 * @returns {{stato: 'certo'|'possibile'|'no', probabilita: number}}
 */
export function verdettoKO(risultato, psResidui = undefined) {
  const niente = { stato: 'no', probabilita: 0 }
  if (!risultato || risultato.immune) return niente

  const ps = psResidui ?? risultato.defPS ?? risultato.defHP
  if (!(ps > 0)) return niente

  const rolls = Array.isArray(risultato.rolls) ? risultato.rolls : []
  if (rolls.length === 0) return niente

  if (risultato.maxDmg < ps) return niente
  if (risultato.minDmg >= ps) return { stato: 'certo', probabilita: 1 }

  // Il caso in mezzo, e l'unico che ha bisogno della convoluzione.
  const [entroUnTurno] = koChanceCumulative(
    rolls, ps, 0, 1, risultato.colpi ?? 1, risultato.rollsFiglio ?? null,
  )
  return { stato: 'possibile', probabilita: entroUnTurno }
}

/**
 * Probabilità che più mosse, una dopo l'altra nello stesso turno, mandino KO.
 * L'ordine conta con la Baccacedro: cura fra un colpo e l'altro.
 */
export function koCombinato(risultati, { ps, max, bacca = false }) {
  const colpi = risultati.flatMap((r) => r.rollsFiglio ? [r.rolls, r.rollsFiglio] : new Array(r.colpi ?? 1).fill(r.rolls))
  return koChanceSitrus(colpi[0], max, { psIniziali: ps, conSitrus: bacca, maxHits: 1, tiriDelTurno: colpi })[0]
}
