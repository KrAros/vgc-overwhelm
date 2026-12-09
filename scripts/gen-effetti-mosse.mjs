// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros
/**
 * scripts/gen-effetti-mosse.mjs <moves.json di Showdown> <data/mods/champions/moves.ts>
 *
 * Scrive la sezione `moves_fx` di it.json e en.json: per ogni mossa con
 * `secondario` in src/data/moves.json, una frase con l'effetto e la sua
 * probabilità. Fonte: i campi `secondary`/`secondaries` di Showdown
 * (https://play.pokemonshowdown.com/data/moves.json). Le mosse con regole
 * proprie (catena di effetti, condizioni) sono nella tabella SPECIALI.
 * Il modulo `champions` di Showdown sovrascrive i dati normali (potenza,
 * precisione, flag, tipo, effetti): Simone ha verificato che sono giusti e
 * che fanno fede. Va rieseguito DOPO gen-flag-dati.mjs, che non li conosce.
 * Scrive anche `accuracy` in src/data/moves.json per ogni mossa (101 = non sbaglia
 * mai, come `accuracy: true` di Showdown). La sezione è del catalogo (scripts/sezioni-locale.mjs): arriva con la lingua,
 * non pesa sul bundle iniziale. Rieseguibile: riscrive la sezione da capo.
 */
import fs from 'node:fs'

const norm = (n) => n.toLowerCase().replace(/[^a-z0-9]/g, '')
// Tre mosse del catalogo hanno il nome scritto male rispetto a Showdown.
const ALIAS = { vicegrip: 'visegrip', florealhealing: 'floralhealing', strenghtsap: 'strengthsap' }
const ps = Object.values(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')))
const idx = new Map(ps.map(m => [norm(m.name), m]))
const mosse = JSON.parse(fs.readFileSync('src/data/moves.json', 'utf8'))

// Le sole sovrascritture del modulo Champions che riguardano i nostri campi.
const TIPI = ['Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy']
const FLAG_SD = { contact: 'contact', punch: 'punch', slicing: 'slicing', sound: 'sound', bullet: 'bullet', pulse: 'pulse', bite: 'bite', vento: 'wind', dance: 'dance' }
const champ = new Map()
if (process.argv[3]) {
  const ts = fs.readFileSync(process.argv[3], 'utf8')
  for (const [, nome, t] of ts.matchAll(/\n\t([a-z0-9]+): \{([\s\S]*?)\n\t\},/g)) {
    const o = {}
    let m
    if ((m = t.match(/basePower: (\d+)/))) o.power = +m[1]
    if ((m = t.match(/accuracy: (true|\d+)/))) o.accuracy = m[1] === 'true' ? 101 : +m[1]
    if ((m = t.match(/flags: \{([^}]*)\}/))) o.flags = new Set([...m[1].matchAll(/(\w+): 1/g)].map(x => x[1]))
    if ((m = t.match(/\n\t\ttype: "(\w+)"/))) o.type = TIPI.indexOf(m[1])
    if (/\n\t\tsecondary: undefined/.test(t)) o.secondary = 'none'
    else if ((m = t.match(/secondary: \{\s*chance: (\d+),\s*(?:(volatileStatus|status): '(\w+)'|boosts: \{\s*(\w+): (-?\d+))/))) {
      o.secondary = { chance: +m[1], ...(m[2] ? { [m[2]]: m[3] } : { boosts: { [m[4]]: +m[5] } }) }
    }
    champ.set(nome, o)
  }
}

const L = {
  it: {
    stat: { atk: "l'Attacco", def: 'la Difesa', spa: "l'Att. Speciale", spd: 'la Dif. Speciale', spe: 'la Velocità', accuracy: 'la Precisione' },
    status: { brn: 'bruciare il bersaglio', par: 'paralizzare il bersaglio', psn: 'avvelenare il bersaglio', tox: 'avvelenare gravemente il bersaglio', frz: 'congelare il bersaglio', slp: 'addormentare il bersaglio', flinch: 'far tentennare il bersaglio', confusion: 'confondere il bersaglio' },
    giu: (c, x) => `${c}% di ${x}`,
    cala: (s, n) => `ridurre di ${n} ${s} del bersaglio`,
    sale: (s, n) => `aumentare di ${n} ${s} di chi la usa`,
    tutte: 'tutte le statistiche',
  },
  en: {
    stat: { atk: 'Attack', def: 'Defense', spa: 'Sp. Atk', spd: 'Sp. Def', spe: 'Speed', accuracy: 'Accuracy' },
    status: { brn: 'burn the target', par: 'paralyze the target', psn: 'poison the target', tox: 'badly poison the target', frz: 'freeze the target', slp: 'put the target to sleep', flinch: 'make the target flinch', confusion: 'confuse the target' },
    giu: (c, x) => `${c}% chance to ${x}`,
    cala: (s, n) => `lower the target's ${s} by ${n}`,
    sale: (s, n) => `raise the user's ${s} by ${n}`,
    tutte: 'all stats',
  },
}

// Effetti che Showdown descrive con regole proprie: scritti a mano.
const SPECIALI = {
  'diamond storm': { it: '50% di aumentare la Difesa di chi la usa di 2', en: "50% chance to raise the user's Defense by 2" },
  'ceaseless edge': { it: 'Lascia Punte sul lato avversario', en: "Leaves Spikes on the target's side" },
  'stone axe': { it: 'Lascia Rocce Acuminate sul lato avversario', en: "Leaves Stealth Rock on the target's side" },
  'electro shot': { it: "Aumenta di 1 l'Att. Speciale di chi la usa al turno di carica; con la pioggia colpisce subito", en: "Raises the user's Sp. Atk by 1 on the charge turn; hits immediately in rain" },
  'order up': { it: 'Se Tatsugiri è nella bocca di Dondozo, aumenta di 1 Attacco, Difesa o Velocità in base alla forma', en: 'If Tatsugiri is in Dondozo\'s mouth, raises Attack, Defense or Speed by 1 depending on its form' },
  'tri attack': { it: '20% di bruciare, paralizzare o congelare il bersaglio', en: '20% chance to burn, paralyze or freeze the target' },
  'dire claw': { it: '30% di avvelenare, paralizzare o addormentare il bersaglio', en: '30% chance to poison, paralyze or put the target to sleep' },
  'thunder fang': { it: '10% di paralizzare e 10% di far tentennare il bersaglio', en: '10% chance to paralyze and 10% to make the target flinch' },
  'ice fang': { it: '10% di congelare e 10% di far tentennare il bersaglio', en: '10% chance to freeze and 10% to make the target flinch' },
  'fire fang': { it: '10% di bruciare e 10% di far tentennare il bersaglio', en: '10% chance to burn and 10% to make the target flinch' },
  'triple arrows': { it: '50% di ridurre la Difesa del bersaglio di 1 e 30% di farlo tentennare', en: "50% chance to lower the target's Defense by 1 and 30% to make it flinch" },
  'anchor shot': { it: 'Il bersaglio non può essere sostituito', en: 'The target cannot switch out' },
  'spirit shackle': { it: 'Il bersaglio non può essere sostituito', en: 'The target cannot switch out' },
  'throat chop': { it: 'Il bersaglio non può usare mosse sonore per 2 turni', en: 'The target cannot use sound moves for 2 turns' },
  'alluring voice': { it: 'Confonde il bersaglio se ha aumentato una statistica in quel turno', en: 'Confuses the target if it raised a stat this turn' },
  'burning jealousy': { it: 'Brucia il bersaglio se ha aumentato una statistica in quel turno', en: 'Burns the target if it raised a stat this turn' },
  'eerie spell': { it: "Toglie 3 PP all'ultima mossa usata dal bersaglio", en: "Removes 3 PP from the target's last move" },
  'sparkling aria': { it: 'Cura la bruciatura del bersaglio', en: "Cures the target's burn" },
  'psychic noise': { it: 'Il bersaglio non può recuperare PS per 2 turni', en: 'The target cannot heal for 2 turns' },
  'salt cure': { it: 'Il bersaglio perde PS ogni turno (1/8 se Acqua o Acciaio, altrimenti 1/16)', en: 'The target loses HP every turn (1/8 if Water or Steel, otherwise 1/16)' },
  'syrup bomb': { it: 'Riduce la Velocità del bersaglio di 1 per 3 turni', en: "Lowers the target's Speed by 1 for 3 turns" },
}

const frase = (lang, p) => {
  const l = L[lang]
  const secs = p.secondaries ?? (p.secondary ? [p.secondary] : [])
  const parti = secs.map(s => {
    const c = s.chance ?? 100
    if (s.status) return l.giu(c, l.status[s.status])
    if (s.volatileStatus) return l.giu(c, l.status[s.volatileStatus])
    if (s.boosts) { const [k, v] = Object.entries(s.boosts)[0]; return l.giu(c, l.cala(l.stat[k], -v)) }
    if (s.self?.boosts) {
      const b = Object.entries(s.self.boosts)
      return l.giu(c, l.sale(b.length > 1 ? l.tutte : l.stat[b[0][0]], b[0][1]))
    }
    return null
  })
  return parti.includes(null) || !parti.length ? null : parti.join(lang === 'it' ? ' e ' : ' and ')
}

let conPrecisione = 0
const sovrascritte = { power: 0, accuracy: 0, flags: 0, type: 0, secondary: 0 }
for (const v of Object.values(mosse)) {
  const chiave = ALIAS[norm(v.name)] ?? norm(v.name)
  const o = champ.get(chiave) ?? {}
  if (o.power !== undefined && o.power !== v.power) { v.power = o.power; sovrascritte.power++ }
  if (o.type !== undefined && o.type !== v.type) { v.type = o.type; sovrascritte.type++ }
  // Flag: quelli di Champions se li sovrascrive, altrimenti quelli di Showdown.
  const flagSD = o.flags ?? new Set(Object.keys(idx.get(chiave)?.flags ?? {}))
  for (const [nostro, loro] of Object.entries(FLAG_SD)) {
    if (!!v[nostro] === flagSD.has(loro)) continue
    if (flagSD.has(loro)) v[nostro] = true
    else delete v[nostro]
    sovrascritte.flags++
  }
  if (o.secondary === 'none' && v.secondario) { delete v.secondario; sovrascritte.secondary++ }
  const a = o.accuracy ?? idx.get(chiave)?.accuracy
  if (a === undefined) continue
  if (o.accuracy !== undefined) sovrascritte.accuracy++
  // Assente = 100%: è il valore di 417 mosse su 810, e non scriverlo costa meno di mezzo kB di bundle.
  if (a === 100) { delete v.accuracy; conPrecisione++; continue }
  v.accuracy = a === true ? 101 : a
  conPrecisione++
}
fs.writeFileSync('src/data/moves.json', JSON.stringify(mosse, null, '\t') + '\n')

const sezione = { it: {}, en: {} }
const senza = []
for (const [slug, v] of Object.entries(mosse)) {
  if (!v.secondario) continue
  const chiave = ALIAS[norm(v.name)] ?? norm(v.name)
  const o = champ.get(chiave)
  const base = idx.get(chiave)
  const p = o?.secondary && o.secondary !== 'none' ? { ...base, secondary: o.secondary, secondaries: undefined } : base
  for (const lang of ['it', 'en']) {
    const testo = SPECIALI[slug]?.[lang] ?? (p && frase(lang, p))
    if (testo) sezione[lang][slug] = testo[0].toUpperCase() + testo.slice(1)
    else if (lang === 'it') senza.push(slug)
  }
}
for (const lang of ['it', 'en']) {
  const file = `src/locales/${lang}.json`
  const loc = JSON.parse(fs.readFileSync(file, 'utf8'))
  loc.moves_fx = sezione[lang]
  fs.writeFileSync(file, JSON.stringify(loc, null, 2) + '\n')
}
console.log(`Champions sovrascrive: ${JSON.stringify(sovrascritte)}; ${conPrecisione} mosse con precisione; ${Object.keys(sezione.it).length} frasi; senza testo: ${senza.join(', ') || 'nessuna'}`)
