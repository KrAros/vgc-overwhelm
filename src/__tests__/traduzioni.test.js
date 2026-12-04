// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * src/__tests__/traduzioni.test.js
 *
 * Che l'interfaccia italiana sia davvero in italiano.
 *
 * ─── IL DIFETTO ────────────────────────────────────────────────────────────
 * Segnalato guardando l'app sul telefono: il bottone diceva «Helping Hand»
 * anche in italiano. Non era una riga dimenticata, era una SECONDA COPIA:
 * cinque delle sei levette sono nomi di mosse, e `moves.*` — la fonte unica,
 * già tradotta — diceva da sempre «Altruismo», «Velaurora», «Distortozona».
 * Le copie in `ui.*` erano invecchiate, e non solo in inglese: dicevano
 * «VeloAurora» e «SchermoLuce» dove i nomi ufficiali sono «Velaurora» e
 * «Schermoluce».
 *
 * È la stessa forma di difetto del badge in F-3 e della conversione SP⇄EV in
 * L: due copie della stessa verità, e quella che nessuno guarda invecchia.
 * Chiusa togliendo le copie, non aggiornandole.
 *
 * ─── COSA GUARDA QUESTO FILE ───────────────────────────────────────────────
 * Non «le tre stringhe che abbiamo corretto», ma la proprietà: **nessuna
 * stringa di interfaccia resta identica nelle due lingue**, salvo un elenco
 * scritto per nome. Un elenco che cresce si vede; un'espressione che si
 * allarga no.
 */

import { describe, it, expect } from 'vitest'
// Il locale italiano NON si può chiamare `it`: è il nome della funzione di
// test di Vitest, e lo shadowing rompe il file prima ancora di eseguirlo.
import inglese from '../locales/en.json' with { type: 'json' }
import italiano from '../locales/it.json' with { type: 'json' }

/** Tutte le chiavi foglia in forma `sezione.chiave`. */
function foglie(oggetto, prefisso = '', acc = {}) {
  for (const [k, v] of Object.entries(oggetto)) {
    const q = prefisso ? `${prefisso}.${k}` : k
    if (v && typeof v === 'object') foglie(v, q, acc)
    else acc[q] = v
  }
  return acc
}

const EN = foglie(inglese)
const IT = foglie(italiano)

/**
 * Le sezioni che sono DATI di gioco, non interfaccia: lì moltissimi nomi
 * coincidono per davvero — le Megapietre si chiamano «Garchompite» in
 * entrambe le lingue, e Surf è Surf.
 */
const eDato = (k) => /^(items|moves|abilities|abilities_desc|abilities_desc_on|abilities_desc_off|natures|types)\./.test(k)

/**
 * Le uniche stringhe di interfaccia che possono restare uguali, e perché.
 * Aggiungerne una è una decisione, quindi si scrive qui e si vede nel diff.
 */
const IDENTICHE_AMMESSE = [
  'eot.ko_arrow',           // "→ KO" — simbolo
  'report.base',            // sigle di colonna, usate identiche in italiano
  'report.boost',
  'report.max',
  'report.min',
  'report.mod',
  'report.sp',
  'report.stat',
  'report.tot',
  'report.share_discord',   // nomi propri
  'report.share_twitter',
  'ui.import_tab_showdown',
  'ui.critShort',           // «Crit» si usa identico nel gergo italiano
  'ui.team1',               // scelta di registro: «team» non si traduce nel VGC
  'ui.team2',
  'aria.preset',            // «Set» è gergo VGC identico in italiano (come «team»)
]

describe('traduzioni — l\'interfaccia italiana è in italiano', () => {
  it('le due lingue hanno esattamente le stesse chiavi', () => {
    // Una chiave presente in una sola lingua è una stringa che in quell'altra
    // ricade sul testo inglese senza che nessuno se ne accorga.
    const soloEn = Object.keys(EN).filter(k => !(k in IT))
    const soloIt = Object.keys(IT).filter(k => !(k in EN))
    expect(soloEn, 'chiavi presenti solo in inglese').toEqual([])
    expect(soloIt, 'chiavi presenti solo in italiano').toEqual([])
  })

  it('nessuna stringa di interfaccia resta in inglese, salvo quelle ammesse', () => {
    const identiche = Object.keys(EN)
      .filter(k => !eDato(k) && IT[k] === EN[k])
      .sort()
    expect(identiche, 'se una è nuova, o va tradotta o va motivata nell\'elenco')
      .toEqual([...IDENTICHE_AMMESSE].sort())
  })

  it('le levette che sono mosse non hanno più una copia in `ui`', () => {
    // Le copie tolte. Se qualcuno le rimette, l'etichetta ricomincia a
    // divergere dal nome della mossa senza che nulla diventi rosso — ed è
    // esattamente com'era prima.
    for (const k of ['helpingHand', 'auroraVeil', 'lightScreen', 'reflect', 'tailwind', 'trick_room', 'aurora_veil']) {
      expect(`ui.${k}` in EN, `ui.${k} è tornata: l'etichetta va presa da moves.*`).toBe(false)
      expect(`ui.${k}` in IT, `ui.${k} è tornata: l'etichetta va presa da moves.*`).toBe(false)
    }
  })

  it('i nomi da cui le levette prendono l\'etichetta sono tradotti', () => {
    // Il controllo che si muove: se `moves.*` non fosse tradotto, puntarci
    // non avrebbe risolto niente e questo test sarebbe verde a vuoto.
    const attese = {
      'helping hand': 'Altruismo',
      'aurora veil': 'Velaurora',
      'light screen': 'Schermoluce',
      'reflect': 'Riflesso',
      'tailwind': 'Ventoincoda',
      'trick room': 'Distortozona',
    }
    for (const [chiave, atteso] of Object.entries(attese)) {
      expect(IT.moves?.[chiave] ?? italiano.moves[chiave], chiave).toBe(atteso)
      expect(italiano.moves[chiave]).not.toBe(inglese.moves[chiave])
    }
  })

  /**
   * ─── NESSUNA STRINGA TRONCATA ────────────────────────────────────────────
   *
   * `en.json` aveva **52** descrizioni di abilità tagliate al primo apostrofo:
   * «Boosts the Pokémon\» e basta. Un problema di escape, non di traduzione —
   * l'italiano era integro — e l'inglese è la lingua predefinita dell'app.
   *
   * Il testo intero esisteva in `data/abilityEffects.js`, che il componente usa
   * come `defaultValue`. Ma una chiave PRESENTE vince sul valore di ripiego:
   * la copia rotta faceva ombra all'originale sano. Due copie, e quella che
   * l'utente leggeva era la sbagliata.
   */
  it('nessuna stringa finisce troncata', () => {
    const tronche = []
    for (const [nome, dizionario] of [['en', inglese], ['it', italiano]]) {
      for (const [chiave, valore] of Object.entries(foglie(dizionario))) {
        if (typeof valore === 'string' && valore.endsWith('\\')) tronche.push(`${nome} ${chiave}`)
      }
    }
    expect(tronche).toEqual([])
  })

  /**
   * ─── I NOMI DELLE ABILITÀ SI LEGGONO DALLA FONTE ─────────────────────────
   *
   * Una descrizione che nomina un'abilità deve farlo con `$t(abilities.X)`,
   * non riscrivendone il nome a mano.
   *
   * Segnalato da Simone una volta sola — «Multiscaglia» invece di
   * «Multisquame» — contate **cinque** traduzioni inventate: Fuocosfera per
   * Fuocardore, Nuotaveloce per Nuotovelox, Nevolocità per Spalaneve. E prima
   * ancora: Intimidazione per Prepotenza, Sfida per Agonismo, Contrario per
   * Inversione.
   *
   * La versione precedente di questo test copriva quattro abilità su 306,
   * elencate a mano. Questa asserisce la proprietà su tutte: nessun nome
   * ufficiale compare come testo letterale dentro una descrizione.
   */
  it('le descrizioni nominano le abilità solo tramite $t(abilities.X)', () => {
    const aMano = []
    for (const [nome, dizionario] of [['en', inglese], ['it', italiano]]) {
      // Nomi lunghi almeno quattro lettere: sotto, il rischio di incrociare
      // una parola comune supera l'informazione.
      const nomi = Object.entries(dizionario.abilities).filter(([, v]) => typeof v === 'string' && v.length > 3)
      for (const sezione of ['abilities_desc', 'abilities_desc_on', 'abilities_desc_off']) {
        for (const [chiave, testo] of Object.entries(dizionario[sezione] || {})) {
          for (const [abilita, ufficiale] of nomi) {
            if (testo.includes(`$t(abilities.${abilita})`)) continue
            const parola = new RegExp(`\\b${ufficiale.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)
            if (parola.test(testo)) aMano.push(`${nome} ${sezione}.${chiave} scrive «${ufficiale}» a mano`)
          }
        }
      }
    }
    expect(aMano).toEqual([])
  })

  it('nessuna stringa italiana contiene una parola inglese rimasta a metà', () => {
    // Le stringhe mezze tradotte non le prende il test qui sopra: «Breakdown
    // turno» è DIVERSO da «Turn breakdown», quindi non risulta identico —
    // eppure la parola inglese è lì in mezzo, e sul telefono si legge.
    //
    // L'elenco è corto e nominato di proposito: sono le parole che in questo
    // progetto hanno un equivalente italiano già in uso altrove. «Team»,
    // «preset», «matchup», «spread» e «boost» NON sono qui: sono gergo che la
    // community italiana usa identico, ed è una scelta di registro presa.
    const parole = ['custom', 'breakdown', 'veil', 'screen', 'tailwind', 'helping']
    const sporche = Object.keys(IT)
      .filter(k => !eDato(k))
      .filter(k => parole.some(w => new RegExp(`\\b${w}`, 'i').test(String(IT[k]))))
      .map(k => `${k} = ${JSON.stringify(IT[k])}`)

    expect(sporche, 'stringhe italiane con una parola inglese dentro').toEqual([])
  })
})

/**
 * ─────────────────────────────────────────────────────────────────────────
 * SESSIONE W — i nomi derivati da un tipo dicono il nome di quel tipo
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Il tipo Bug era tradotto «Insetto» invece di «Coleottero». Ma la parola non
 * stava in un punto solo: `bug gem` diceva «Gemma Insetto», `bug memory`
 * «Memoria Insetto», e la descrizione di Swarm «mosse Insetto». Correggere
 * solo `types.Bug` avrebbe lasciato l'interfaccia a dire due nomi per la
 * stessa cosa — la famiglia di difetti della sessione M.
 *
 * La proprietà è quella che il file già rispettava per gli altri diciassette
 * tipi, e che nessuno sorvegliava: `Gemma X` e `Memoria X` scrivono ESATTAMENTE
 * il nome del tipo. Non è un nome ufficiale dedotto a mente, è la convenzione
 * misurata sulle 34 voci esistenti.
 *
 * Falsificabile per costruzione: rimettere «Insetto» in uno qualsiasi dei tre
 * punti fa diventare rosso questo blocco.
 */
describe('i nomi che derivano da un tipo', () => {
  const LINGUE = { it: italiano, en: inglese }

  for (const [sigla, dizionario] of Object.entries(LINGUE)) {
    const tipi = dizionario.types ?? {}
    const oggetti = dizionario.items ?? {}

    it(`${sigla}: ogni «gem» e ogni «memory» nomina il proprio tipo`, () => {
      const sbagliati = []
      for (const [chiave, valore] of Object.entries(oggetti)) {
        const m = chiave.match(/^(\w+) (gem|memory)$/)
        if (!m) continue
        // La chiave è minuscola («bug»), `types` è capitalizzato («Bug»).
        const nomeTipo = Object.entries(tipi)
          .find(([k]) => k.toLowerCase() === m[1])?.[1]
        if (!nomeTipo) continue
        if (!valore.includes(nomeTipo)) sbagliati.push(`${chiave} = "${valore}" ma types.${m[1]} = "${nomeTipo}"`)
      }
      expect(sbagliati).toEqual([])
    })
  }

  it('il controllo: la proprietà ha davvero dei casi da guardare', () => {
    // Senza questa riga il blocco passerebbe con zero coppie trovate, che è la
    // sonda cieca vista otto volte nella sessione L.
    const coppie = Object.keys(italiano.items ?? {}).filter(k => /^(\w+) (gem|memory)$/.test(k))
    expect(coppie.length).toBeGreaterThan(30)
  })

  it('nessuna descrizione italiana chiama ancora «Insetto» il tipo', () => {
    // «Insettocchi» è il nome dell'abilità Compound Eyes e resta: la regex
    // cerca la parola intera, non il prefisso.
    const sporche = []
    const visita = (o, via = '') => {
      for (const [k, v] of Object.entries(o)) {
        if (typeof v === 'string') { if (/\bInsetto\b/.test(v)) sporche.push(`${via}${k} = ${v}`) }
        else if (v && typeof v === 'object') visita(v, `${via}${k}.`)
      }
    }
    visita(italiano)
    expect(sporche).toEqual([])
  })
})

/**
 * ─────────────────────────────────────────────────────────────────────────
 * SESSIONE Y — le etichette che contengono un nome di mossa
 * ─────────────────────────────────────────────────────────────────────────
 *
 * `editor.last_respects_allies` diceva «Last Respects — Alleati KO:» anche in
 * italiano: metà tradotta, con il nome della mossa ricopiato a mano dentro una
 * stringa di interfaccia. Intanto `moves.last respects` diceva già «Omaggio ai
 * KO» — la fonte c'era, e nessuno la leggeva.
 *
 * È il difetto della sessione M, che allora tolse sette chiavi `ui.*`
 * duplicate. Questa era sfuggita perché non è una copia INTERA di un nome: lo
 * contiene dentro una frase più lunga, quindi il test di M — che cerca stringhe
 * identiche fra le due lingue — non poteva vederla.
 *
 * La correzione usa il nesting di i18next, come la sessione Q per i nomi delle
 * abilità dentro le descrizioni.
 */
describe('le etichette non ricopiano i nomi delle mosse', () => {
  const NOMI_LUNGHI = Object.entries(inglese.moves)
    .filter(([, n]) => n.length >= 8)

  for (const [sigla, dizionario] of Object.entries({ it: italiano, en: inglese })) {
    it(`${sigla}: nessuna stringa di interfaccia contiene un nome di mossa scritto a mano`, () => {
      const sporche = []
      for (const sezione of ['ui', 'editor', 'report']) {
        for (const [k, v] of Object.entries(dizionario[sezione] ?? {})) {
          if (typeof v !== 'string') continue
          // Il testo di esempio dell'incolla è Showdown vero, quindi in inglese
          // per costruzione: è l'unica esclusione, ed è nominata.
          // ── LE ESCLUSIONI, NOMINATE E CONTATE ──────────────────────────
          //  import_paste_*   il testo di esempio è Showdown vero, quindi in
          //                   inglese per costruzione
          //  report.sandstorm è il METEO, non la mossa: in italiano il meteo è
          //                   «Tempesta di sabbia» e la mossa «Terrempesta».
          //                   Stessa parola in inglese, due concetti — leggerlo
          //                   da `moves` mostrerebbe il nome sbagliato
          const ESCLUSE = ['ui.import_paste_single', 'ui.import_paste_team', 'report.sandstorm']
          if (ESCLUSE.includes(`${sezione}.${k}`)) continue
          // `$t(...)` è la lettura dalla fonte, cioè la correzione: non è una copia.
          const senzaNesting = v.replace(/\$t\([^)]*\)/g, '')
          for (const [chiave, nome] of NOMI_LUNGHI) {
            if (senzaNesting.toLowerCase().includes(nome.toLowerCase()))
              sporche.push(`${sezione}.${k} contiene "${nome}" — si legge da moves.${chiave}`)
          }
        }
      }
      expect(sporche).toEqual([])
    })
  }

  it('il controllo: la proprietà ha dei nomi da cercare', () => {
    expect(NOMI_LUNGHI.length).toBeGreaterThan(200)
  })
})
