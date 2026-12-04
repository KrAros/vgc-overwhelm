// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * src/__tests__/coloriAbilita.test.jsx
 *
 * Che colore ha il riquadro di ogni abilità, e in quale stato.
 *
 * ─── PERCHÉ ESISTE ─────────────────────────────────────────────────────────
 *
 * Prima della sessione Q **nessun test importava `AbilityFlags`**. Verificato
 * sugli import, non cercando il nome: i file che il `grep` segnalava
 * contenevano `abilityFlags`, il campo dati, non il componente.
 *
 * Significa che i colori si potevano riscrivere tutti — compreso sbagliarli —
 * senza che una sola riga diventasse rossa. Zero casi capaci di muoversi, cioè
 * il criterio vuoto che le regole di ingaggio vietano.
 *
 * ─── COSA HA MOSTRATO LA FOTOGRAFIA ────────────────────────────────────────
 *
 * Che convivevano DUE convenzioni opposte, più una terza:
 *
 *   guidati dallo stato   chlorophyll, defiant, competitive
 *                         grigio quando spento, colorato quando attivo
 *   colore fisso          flash fire, multiscale, supreme overlord, intimidate
 *                         stesso colore acceso e spento: cambia solo il testo
 *   semantici             le dieci di COLOR_MAP, colore per «cosa fa»
 *
 * E `competitive` si accendeva di ROSA nella stessa identica condizione in cui
 * `defiant` si accende di verde.
 *
 * ─── COME SI LEGGE QUESTO FILE ─────────────────────────────────────────────
 *
 * La tabella è una CARATTERIZZAZIONE: non dice come dovrebbe essere, dice
 * com'era il giorno in cui è stata scattata. Ogni riga che cambia durante la
 * sessione va cambiata a mano e attribuita — è il modo in cui il colore nuovo
 * diventa una decisione invece di un effetto collaterale.
 */

import { describe, it, expect, beforeAll } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import AbilityFlags from '../components/editor/AbilityFlags.jsx'
import { AbilitySelect, ItemSearch } from '../components/editor/SearchSelects.jsx'
import { caricaLingua } from '../i18n.js'
import gapNoti from '../data/gapNoti.json' with { type: 'json' }
import it_ from '../locales/it.json' with { type: 'json' }

/**
 * ─── PERCHÉ SI ASPETTA LA LINGUA ───────────────────────────────────────────
 *
 * Qui c'era `import '../i18n.js'`, per il solo effetto collaterale: bastava,
 * perché l'inglese INTERO entrava nel bundle all'import.
 *
 * Da quando il file di traduzione è tagliato in due — guscio statico,
 * cataloghi a richiesta, vedi `sezioni-locale.mjs` — le descrizioni delle
 * abilità arrivano col caricamento. Senza aspettarlo i riquadri
 * renderizzavano `abilities_desc.huge-power` invece del testo, e trentasei
 * casi cadevano.
 *
 * Aspettarla è anche più onesto di com'era: questo file rende un componente
 * che ha bisogno del dizionario, e adesso lo dice.
 */
beforeAll(() => caricaLingua('en'))

/**
 * La famiglia di colore del riquadro: la prima classe `bg-<nome>-<n>/<a>`.
 *
 * Si guarda il FONDO e non il testo perché è il fondo a dare il colpo d'occhio,
 * ed è l'unica parte presente in tutti e tre i tipi di riquadro.
 */
function famigliaColore(html) {
  const m = html.match(/bg-([a-z]+)-\d{2,3}\//)
  if (m) return m[1]
  if (html.includes('text-amber-300')) return 'amber(badge)'
  return html.trim() ? '?' : '(niente)'
}

function rendi(ability, extra = {}) {
  const props = {
    ability,
    flags: {},
    opponentHasIntimidateActive: false,
    onFlagChange: () => {},
    weather: null,
    ...extra,
  }
  return renderToStaticMarkup(<AbilityFlags {...props} />)
}

/**
 * [abilità, stato, colore atteso, descrizione dello stato]
 *
 * Aggiornata in Q/2: 19 righe su 30 sono cambiate, e ognuna è una decisione.
 * Il colore ora dice UNA cosa — se uno stato variabile è attivo — invece di
 * contendersi il canale fra «cosa fa l'abilità» e «è accesa».
 */
const CASI = [
  // ── stato dal campo o dall'avversario ────────────────────────────────────
  ['chlorophyll',      {},                                     'gray',  'nessun meteo'],
  ['chlorophyll',      { weather: 'sun' },                     'green', 'sole'],
  ['defiant',          {},                                     'gray',  'nessun Intimidate'],
  ['defiant',          { opponentHasIntimidateActive: true },  'green', 'Intimidate avversario'],
  ['competitive',      {},                                     'gray',  'nessun Intimidate'],
  // era ROSA: stessa condizione di defiant, colore diverso. Divergenza chiusa.
  ['competitive',      { opponentHasIntimidateActive: true },  'green', 'Intimidate avversario'],

  // ── stato da una levetta: prima il fondo NON cambiava ────────────────────
  ['flash fire',       {},                                     'gray',  'levetta spenta'],
  ['flash fire',       { flags: { flashFireActive: true } },   'green', 'levetta accesa'],
  // Multiscale non ha piu' una levetta: legge i punti salute. Le due righe
  // dicevano «levetta spenta / accesa», adesso dicono «non e' a vita piena /
  // lo e'» — stesso colore, altra causa. La terza riga e' nuova e presidia il
  // default: senza punti salute il riquadro non deve dichiarare NIENTE, e in
  // particolare non deve dire «attivo» perche' 0 === 0.
  ['multiscale',       { ps: 90, psMax: 175 },                 'gray',  'non e\' a vita piena'],
  ['multiscale',       { ps: 175, psMax: 175 },                'green', 'a vita piena'],
  ['multiscale',       {},                                     'gray',  'punti salute non passati'],
  // Le cinque a vita bassa: stessa storia, soglia diversa. Blaze sotto un
  // terzo, Sconfittite sotto la meta' — e sono le soglie del riferimento.
  ['blaze',            { ps: 90, psMax: 175 },                 'gray',  'sopra un terzo'],
  ['blaze',            { ps: 58, psMax: 175 },                 'green', 'sotto un terzo'],
  ['defeatist',        { ps: 90, psMax: 175 },                 'gray',  'sopra la meta\''],
  ['defeatist',        { ps: 87, psMax: 175 },                 'green', 'sotto la meta\''],
  // ── I due casi che stanno FRA le due soglie ────────────────────────────
  // 80/175 è il 45,7%: sotto la metà, sopra un terzo. Senza queste due righe
  // si può scambiare una soglia con l'altra e restare verdi — provato, e
  // restava verde. È il punto in cui le due condizioni si separano.
  ['blaze',            { ps: 80, psMax: 175 },                 'gray',  'fra un terzo e la meta\''],
  ['defeatist',        { ps: 80, psMax: 175 },                 'green', 'fra un terzo e la meta\''],
  ['supreme overlord', { flags: { supremeOverlordKOs: 0 } },   'gray',  'nessun KO alleato'],
  ['supreme overlord', { flags: { supremeOverlordKOs: 3 } },   'green', 'tre KO alleati'],
  ['intimidate',       {},                                     'gray',  'levetta spenta'],
  ['intimidate',       { flags: { intimidateActive: true } },  'green', 'levetta accesa'],

  // ── le dieci che erano colorate per «cosa fanno» ─────────────────────────
  // Sempre attive, nessuno stato da calcolare: grigie. Il limite è dichiarato
  // nella tavolozza — grigio qui vuol dire «nessuno stato calcolabile», non
  // «inattiva».
  ['huge power',       {}, 'gray', 'statico'],
  ['pure power',       {}, 'gray', 'statico'],
  ['adaptability',     {}, 'gray', 'statico'],
  ['fire mane',        {}, 'gray', 'statico'],
  ['tough claws',      {}, 'gray', 'statico'],
  ['thick fat',        {}, 'gray', 'statico'],
  ['filter',           {}, 'gray', 'statico'],
  ['solid rock',       {}, 'gray', 'statico'],
  ['fluffy',           {}, 'gray', 'statico'],
  ['levitate',         {}, 'gray', 'statico'],

  // ── le quattro -ate: lo stato viene dal MOVESET (Q/3b) ───────────────────
  // Senza mosse Normali l'abilità è del tutto inerte, e prima di Q quel
  // difetto di costruzione era invisibile: grigio identico a quando lavorava.
  ['pixilate',         {},                                        'gray',  'nessun moveset'],
  // Protect è Normale ma di stato: non fa danno, quindi l'abilità non muove
  // nessun numero. Il caso è qui apposta — al primo giro dava verde.
  ['pixilate',         { moves: ['earthquake', 'protect'] },      'gray',  'solo una Normale di stato'],
  ['pixilate',         { moves: ['hyper voice', 'earthquake'] },  'green', 'ha Hyper Voice'],
  ['aerilate',         { moves: ['hyper voice'] },                'green', 'ha Hyper Voice'],
  ['refrigerate',      { moves: ['hyper voice'] },                'green', 'ha Hyper Voice'],
  ['dragonize',        { moves: ['hyper voice'] },                'green', 'ha Hyper Voice'],
  // Palla Clima è Normale solo SENZA meteo: sotto il sole è Fuoco, e il motore
  // applica le -ate solo dopo la conversione del meteo. Guardare il tipo base
  // direbbe «verde» su un set in cui l'abilità non tocca niente.
  ['pixilate',         { moves: ['weather ball'] },               'green', 'Palla Clima senza meteo'],
  ['pixilate',         { moves: ['weather ball'], weather: 'sun' }, 'gray', 'Palla Clima sotto il sole'],

  // ── il default ───────────────────────────────────────────────────────────
  ['poison heal',      {}, 'gray', 'statico'],
  ['sturdy',           {}, 'gray', 'statico'],
]

describe('colori dei riquadri abilità — caratterizzazione', () => {
  /**
   * Senza questa asserzione il file passerebbe anche se `AbilityFlags`
   * restituisse `null` per tutto: trenta «(niente)» confrontati con trenta
   * «(niente)». È la sonda cieca che la sessione L ha trovato otto volte.
   */
  it('i casi renderizzano davvero qualcosa', () => {
    const vuoti = CASI.filter(([a, extra]) => famigliaColore(rendi(a, extra)) === '(niente)')
    expect(vuoti.map(([a]) => a)).toEqual([])
  })

  it.each(CASI)('%s (%o) → %s', (ability, extra, atteso) => {
    expect(famigliaColore(rendi(ability, extra))).toBe(atteso)
  })
})

describe('nessuna stringa italiana scritta dentro il JSX', () => {
  /**
   * `'nessun boost'` era hardcoded in italiano nel riquadro di Supreme
   * Overlord: un utente inglese lo leggeva così. È la famiglia di difetti
   * della sessione M, e `traduzioni.test.js` non poteva vederlo — sorveglia i
   * file di traduzione, non le stringhe scritte nei componenti.
   *
   * La suite gira in inglese, quindi qui basta cercare la parola italiana.
   * Non è una rete generale contro l'hardcoding: copre i riquadri di questo
   * file, e questo è il suo confine.
   */
  const ITALIANE = ['nessun boost']

  it.each(CASI)('%s (%o) non mostra italiano in inglese', (ability, extra) => {
    const html = rendi(ability, extra).toLowerCase()
    expect(ITALIANE.filter((p) => html.includes(p))).toEqual([])
  })
})

describe('nessuna chiave di traduzione mostrata all\'utente', () => {
  /**
   * ─── IL RISCHIO INTRODOTTO DA T ──────────────────────────────────────────
   *
   * Togliendo `defaultValue: ABILITY_EFFECTS[key]?.desc` dal componente, una
   * chiave mancante non ricade più su un testo: i18next restituisce la CHIAVE,
   * e l'utente legge `abilities_desc_on.multiscale` dentro il riquadro.
   *
   * È il prezzo di avere una fonte sola, e va sorvegliato invece che sperato.
   * Verificato prima di togliere il ripiego che i due insiemi coincidessero —
   * 198 e 198 — ma un insieme che coincide oggi può divergere domani.
   */
  it.each(CASI)('%s (%o) non mostra una chiave grezza', (ability, extra) => {
    const html = rendi(ability, extra)
    const grezze = [...html.matchAll(/abilities_desc(_on|_off)?\.[a-z0-9-]+/g)].map((m) => m[0])
    expect(grezze).toEqual([])
  })
})

describe('la proprietà stabilita dalla sessione Q', () => {
  /**
   * Attivata in Q/2. Prima falliva su 19 casi su 30.
   *
   * È l'asserzione che impedisce a un colore nuovo di rientrare di soppiatto:
   * qualunque tinta fuori dalle tre — un rosso «solo per questa abilità», un
   * viola «che sta bene» — fa diventare rosso questo test.
   */
  it('ogni riquadro usa solo grigio, verde o ambra', () => {
    const fuori = CASI
      .map(([a, extra]) => [a, famigliaColore(rendi(a, extra))])
      .filter(([, c]) => !['gray', 'green', 'amber(badge)'].includes(c))
    expect(fuori).toEqual([])
  })
})

/**
 * ─────────────────────────────────────────────────────────────────────────
 * SESSIONE EE — l'avviso «non calcolata» non deve spostare il layout
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Era un secondo blocco sotto la descrizione, e aggiungeva 40 px: cambiando
 * Pokémon la riga «Stat», i cursori e le mosse saltavano. Ora è un segnalino
 * inline nella stessa riga della descrizione — misurato, y(Stat) resta 917 px
 * in tutti e tre i casi, dove col blocco scendeva a 957.
 *
 * Il colore lo sorvegliava già il blocco qui sopra. La FORMA no: rimettendo il
 * riquadro dentro la descrizione, i test dei colori restavano tutti verdi.
 * Trovato provando la perturbazione, non ragionandoci.
 */
describe('l’avviso «non calcolata» sta sul chip, in un posto solo', () => {
  /**
   * ─── DOVE STA, E PERCHÉ NON PIÙ NELLA DESCRIZIONE ──────────────────────
   *
   * Nella sessione EE il segnalino stava dentro il riquadro della descrizione
   * (per non aggiungere altezza). Dal pannello a chip vive sul chip
   * dell'abilità, come triangolo ambra, e la frase intera è in fondo al popup:
   * la descrizione dice cosa fa l'abilità nel gioco, il chip dice che noi non
   * la calcoliamo. Stesso criterio di EE — niente blocco che sposta il layout —
   * ma un posto solo invece di tre forme.
   *
   * Il segnale è un FRATELLO del bottone, non un figlio: dentro un <button> i
   * figli perdono il proprio ruolo e l'`aria-label` non lo leggerebbe nessuno.
   */
  const CON_ENTRAMBI = gapNoti.abilita.find(
    a => (it_.abilities_desc?.[a.replace(/ /g, '-')] ?? '').length > 40,
  )
  const chip = (ability) => renderToStaticMarkup(<AbilitySelect value={ability} abilities={[ability]} onChange={() => {}} />)

  it('il caso di prova ha davvero sia descrizione sia avviso', () => {
    expect(CON_ENTRAMBI, 'nessuna abilità nel divario ha una descrizione: caso di prova impossibile').toBeTruthy()
    expect(chip(CON_ENTRAMBI)).toMatch(/role="note"/)
    expect(rendi(CON_ENTRAMBI).replace(/<[^>]*>/g, '').trim().length, 'testo della descrizione').toBeGreaterThan(30)
  })

  it('un posto solo: la descrizione non porta più l’avviso', () => {
    expect(rendi(CON_ENTRAMBI)).not.toMatch(/role="note"/)
  })

  it('sul chip è un <span> accanto al bottone, mai un blocco', () => {
    const html = chip(CON_ENTRAMBI)
    expect(html, 'un <div role="note"> è il riquadro a blocco').not.toMatch(/<div[^>]*role="note"/)
    expect(html).toMatch(/<span[^>]*role="note"/)
    expect(html.replace(/<button[\s\S]*?<\/button>/, ''), 'l’avviso non sta dentro il bottone').toMatch(/role="note"/)
  })

  it('porta con sé la frase intera', () => {
    const aria = chip(CON_ENTRAMBI).match(/<span[^>]*role="note"[^>]*aria-label="([^"]*)"/)
    expect(aria?.[1]?.length ?? 0).toBeGreaterThan(25)
  })

  /** Il controllo che si muove: senza, il blocco passerebbe anche con l'avviso
   *  sempre acceso. */
  it('un’abilità fuori dal divario non lo porta', () => {
    expect(chip('intimidate')).not.toMatch(/role="note"/)
  })

  it('lo strumento nel divario lo porta, e uno calcolato no', () => {
    const conAvviso = renderToStaticMarkup(<ItemSearch value={gapNoti.strumenti[0]} onChange={() => {}} />)
    expect(conAvviso).toMatch(/<span[^>]*role="note"/)
    expect(renderToStaticMarkup(<ItemSearch value="leftovers" onChange={() => {}} />)).not.toMatch(/role="note"/)
  })
})
