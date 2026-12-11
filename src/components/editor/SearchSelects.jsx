// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import useCalcStore from '../../store/useCalcStore'
import { useState } from 'react'
import pokemonData from '../../data/pokemon.json'
import { cercaSpecie, ordinaPerRoster } from '../../utils/nomiPokemon'
import movesData   from '../../data/moves.json'
import itemsData   from '../../data/items.json'
import { TYPE_NAMES, TYPE_COLORS } from '../../data/typeChart.js'
import { tipoDaAbilita, tipoPallaClima } from '../../lib/rules.js'
import { potenzaMostrata } from '../../lib/potenzaMostrata.js'
import { mossaNonCalcolata, abilitaNonCalcolata, strumentoNonCalcolato } from '../../lib/gap.js'
import BadgeNonCalcolata, { SegnalinoNonCalcolata } from './BadgeNonCalcolata.jsx'
import BadgeTipo, { TestoAdattato } from './BadgeTipo.jsx'
import ScegliChip from './ScegliChip.jsx'
import { LevettaAbilita } from './AbilityFlags.jsx'
import { flagLevetta } from '../../lib/flagLevetta.js'
import { normalizeAbilityKey } from '../../data/abilityEffects.js'
import { IconaAbilita, IconaStrumento, IconaCategoria } from './iconeChip.jsx'
import { useTranslation } from 'react-i18next'
import i18n from '../../i18n.js'

const ALL_POKEMON = Object.keys(pokemonData).sort()
const ALL_MOVES   = Object.keys(movesData).sort()
const ALL_ITEMS   = Object.keys(itemsData).sort()

/**
 * ─── LA RICERCA BIDIREZIONALE SENZA L'IMPORT DIRETTO ───────────────────────
 * Questo file importava `it.json` per conto suo, ed era il motivo per cui il
 * locale italiano non poteva uscire dal bundle: anche togliendolo da
 * `i18n.js` sarebbe rientrato da qui.
 *
 * Ora le traduzioni si chiedono a i18next, che tiene in memoria i pacchetti
 * **caricati**. Per un utente italiano sono due — `en` (fallback, sempre nel
 * bundle) e `it` — quindi cercare "terremoto" o "earthquake" funziona
 * entrambe le volte, come prima. Per un utente inglese c'è solo `en`: la
 * ricerca in italiano non è disponibile, il che è coerente con un'interfaccia
 * che è tutta in inglese.
 *
 * Non si usa `t()` in un ciclo: sarebbero ottocento chiamate per battuta.
 * `getResourceBundle` restituisce l'oggetto e il confronto avviene su quello.
 */
function nomiTradotti(sezione) {
  const nomi = []
  for (const lingua of i18n.languages || []) {
    const pacchetto = i18n.getResourceBundle(lingua, 'translation')
    if (pacchetto?.[sezione]) nomi.push(pacchetto[sezione])
  }
  return nomi
}

/** true se `chiave` corrisponde alla query in inglese o in una lingua caricata. */
function corrisponde(chiave, query, sezione) {
  if (chiave.toLowerCase().includes(query)) return true
  for (const nomi of nomiTradotti(sezione)) {
    const tradotto = nomi[chiave]
    if (tradotto && tradotto.toLowerCase().includes(query)) return true
  }
  return false
}

// ─── PokemonSearch ────────────────────────────────────────────────────────────

export function PokemonSearch({ value, onChange }) {
  const { t } = useTranslation()
  const [query, setQuery]   = useState('')
  const [focused, setFocused] = useState(false)
  const [open, setOpen]     = useState(false)

  /**
   * ─── LA RICERCA IGNORA I SEGNI, E GUARDA ANCHE IL NOME ───────────────────
   *
   * Prima confrontava la query con lo SLUG e basta, con un `includes` secco.
   * Le chiavi usano il trattino, quindi scrivere uno spazio dava **zero
   * risultati**: «iron h» → 0, «flutter m» → 0, «chi y» → 0. Bisognava
   * indovinare il trattino, e sono 241 le specie con la chiave composta.
   *
   * E il nome vero non lo guardava affatto: `Mr. Mime` e `Type: Null` si
   * trovano solo scrivendo `mr-mime` e `type-null`.
   *
   * Ora si confrontano slug e nome dopo aver tolto tutto ciò che non è lettera
   * o cifra, da entrambe le parti: una regola sola che copre spazi, trattini,
   * punti e due punti insieme.
   */
  const filtered = query.length >= 2
    // Le specie che Champions ha vengono prima: la lista si ferma a 20, e
    // senza ordinamento quei venti erano i primi in alfabeto — spesso tutti di
    // fuori. Ordina e basta: non nasconde e non etichetta, perché il registro
    // ha falsi negativi noti (vedi `ordinaPerRoster`).
    ? ordinaPerRoster(ALL_POKEMON.filter(p => cercaSpecie(p, query))).slice(0, 20)
    : []

  const hasValue = focused ? query.length > 0 : !!value

  const handleClear = (e) => {
    e.preventDefault()
    setQuery('')
    onChange('')
    setOpen(false)
  }

  return (
    <div className="relative flex items-center">
      <svg className="pointer-events-none absolute left-3 text-brace max-[721px]:hidden" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></svg>
      <input
        className="h-9 max-[721px]:h-11 w-full min-w-0 rounded-lg bg-gray-800 text-xs max-[721px]:text-base text-gray-100 pl-10 max-[721px]:pl-3 pr-9 max-[721px]:pr-3 outline-none capitalize hover:bg-gray-700 border border-transparent focus:border-brace"
        aria-label={t("ui.search_pokemon")}
        placeholder={t("ui.search_pokemon")}
        value={focused ? query : (value || '')}
        onChange={e => { setQuery(e.target.value); setOpen(true) }}
        onFocus={() => { setFocused(true); setQuery(''); setOpen(true) }}
        onBlur={() => {
          setTimeout(() => { setFocused(false); setOpen(false); setQuery('') }, 150)
        }}
      />
      {hasValue && (
        <button
          type="button"
          aria-label={t('aria.clear_pokemon')}
          onMouseDown={handleClear}
          // Sul telefono esce dal campo: riquadro suo da 44×44 (mockup).
          /* 24×24 è il minimo di WCAG 2.5.8: il bersaglio misurava 10×16 e
             stava a distanza ZERO dal campo di testo, quindi col pollice si
             centrava l'uno per l'altro. Il glifo resta della stessa dimensione
             — cresce solo l'area toccabile. `top-1/2 -translate-y-1/2` allinea
             questa copia all'altra (riga ~237), che già lo faceva. */
          className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-gray-400 hover:text-white text-xs font-medium focus:outline-none max-[721px]:static max-[721px]:translate-y-0 max-[721px]:ml-2 max-[721px]:size-11 max-[721px]:shrink-0 max-[721px]:rounded-lg max-[721px]:border max-[721px]:border-line max-[721px]:bg-gray-800 max-[721px]:text-xl"
        >
          ✕
        </button>
      )}
      {open && filtered.length > 0 && (
        <div className="absolute z-50 w-full top-full bg-gray-800 border border-gray-600 rounded mt-1 max-h-48 overflow-y-auto">
          {filtered.map(p => (
            <div
              key={p}
              className="px-2 py-1 text-sm text-gray-300 hover:bg-gray-700 cursor-pointer capitalize"
              onMouseDown={() => { onChange(p); setQuery(''); setOpen(false) }}
            >
              {p}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── MoveSearch ───────────────────────────────────────────────────────────────

// Fisico arancio, speciale viola, stato grigio (come nel mockup del popup mosse).
// Flag mostrati come badge nella scheda (prioritaria ed effetto secondario no: la priorità ha il suo riquadro).
const FLAG_MOSSA = ['contact', 'dance', 'sound', 'bullet', 'pulse', 'punch', 'slicing', 'vento', 'bite', 'spread', 'colpi', 'rinculo', 'koSecco', 'potenzaCrescente', 'useDefAsStat']
const COLORE_CATEGORIA = ['border-orange-400/50 bg-orange-400/15 text-orange-300', 'border-violet-400/50 bg-violet-400/15 text-violet-300', 'border-gray-400/50 bg-gray-400/15 text-gray-300']

export function MoveSearch({ value, onChange, placeholder, ability, slot = null, terreno = null, avversarioConIntimidate = false, apertoIniziale = false }) {
  const { t, i18n } = useTranslation()
  const weather = useCalcStore(s => s.weather)

  const moveDetails = movesData[value]

  // Palla Clima: tipo e BP cambiano col meteo. La tabella sta in
  // `lib/rules.js` dalla sessione Q — qui ce n'era una copia con due chiavi in
  // più, `sandstorm` e `hail`, che erano una normalizzazione riscritta a mano
  // dentro il componente. Ora la fa `normalizzaMeteo`, che è la stessa
  // funzione da cui passa il motore, e che gestisce anche il maiuscolo.
  const isWeatherBall = value === 'weather ball'
  const wbTypeIdx = tipoPallaClima(value, weather, ability)
  const baseType = isWeatherBall && wbTypeIdx !== null ? wbTypeIdx : moveDetails?.type
  // La stessa funzione del motore: Liquid Voice, Normalize e «-ate».
  const conAbilita = (m, tipo) => tipoDaAbilita(normalizeAbilityKey(ability || ''), m, tipo, movesData[m]?.sound === true).tipo
  const displayType = conAbilita(value, baseType)

  // ─── LA POTENZA NON SI DECIDE QUI ────────────────────────────────────────
  //
  // Qui c'erano tre casi speciali — Palla Clima, le mosse dai punti salute — e
  // stavano diventando cinque. La domanda «quale potenza usa il motore per
  // questa mossa?» ha una risposta sola, e adesso vive in
  // `lib/potenzaMostrata.js`, che la costruisce nell'ORDINE del motore e ha un
  // presidio che la confronta con `effectiveBP` mossa per mossa.
  //
  // Zero significa «dipende dall'avversario, e qui c'è un Pokémon solo»: la
  // riga scrive il trattino, ed è la risposta giusta.
  const displayBP = potenzaMostrata(value, slot, {
    meteo: weather, terreno, avversarioConIntimidate,
  })

  const etichetta = (m) => t(`moves.${m}`, { defaultValue: m.replace(/-/g, ' ') })
  const nomeTipo = (tipo) => t(`types.${TYPE_NAMES[tipo]}`, { defaultValue: TYPE_NAMES[tipo] })
  const filtra = (q) => q.length >= 2
    ? ALL_MOVES.filter(m => corrisponde(m, q.toLowerCase(), 'moves')).slice(0, 20)
        .map(m => ({ chiave: m, etichetta: etichetta(m) }))
    : []

  // Anteprima nel popup: scheda con ciò che moves.json sa (tipo, categoria,
  // potenza, priorità, contatto). Precisione ed effetto non ci sono e non si inventano.
  const anteprima = (m) => {
    const d = movesData[m]
    if (!d) return null
    const tipo = conAbilita(m, tipoPallaClima(m, weather, ability) ?? d.type)
    const fx = i18n.exists(`moves_fx.${m}`) ? t(`moves_fx.${m}`) : null
    const celle = [
      [t('editor.power'), d.power > 0 ? d.power : '—'],
      [t('editor.accuracy'), (d.accuracy ?? 100) > 100 ? '—' : `${d.accuracy ?? 100}%`], // assente = 100% (gen-effetti-mosse)
      [t('editor.priority'), d.priority ? `${d.priority > 0 ? '+' : ''}${d.priority}` : '0'],
    ]
    return (
      <div className="rounded-[10px] border border-gray-700 bg-gray-900 p-3">
        <div className="mb-2 flex items-center gap-2">
          <BadgeTipo nome={nomeTipo(tipo)} colore={TYPE_COLORS[TYPE_NAMES[tipo]] || 'bg-gray-600 text-white'} />
          <TestoAdattato testo={etichetta(m)} />
          <span className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 text-xs font-medium [&>svg]:size-3.5 ${COLORE_CATEGORIA[d.category] ?? COLORE_CATEGORIA[2]}`}>
            <IconaCategoria categoria={d.category} />{t(`editor.cat_${d.category}`)}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          {celle.map(([k, v]) => (
            <div key={k} className="min-w-0 rounded-lg bg-gray-800 px-1 py-2">
              <small className="block truncate text-xs text-gray-400">{k}</small>
              <strong className="text-xl font-medium">{v}</strong>
            </div>
          ))}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {FLAG_MOSSA.filter(k => d[k] || (k === 'rinculo' && d.recoil)).map(k => (
            <span key={k} className="inline-flex rounded-md border border-brace/40 px-2 text-xs font-medium text-brace">{t(`editor.flag_${k}`)}</span>
          ))}
          {fx && <span className="inline-flex rounded-md border border-amber-300/50 px-2 text-xs font-medium text-amber-300">{t('editor.flag_effect')}</span>}
        </div>
        {fx && <p className="mt-2 rounded-lg bg-gray-800 px-2.5 py-2 text-xs leading-[1.45] text-gray-300">{fx}</p>}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 h-9">
      <div className="relative min-w-0 flex-1">
        <ScegliChip
          icona={<IconaCategoria categoria={moveDetails?.category ?? 2} />}
          nome={t('editor.move_slot')}
          valore={value ? etichetta(value) : placeholder}
          selezionato={value}
          onScegli={onChange}
          filtra={filtra}
          suggerimento={t('aria.search_move')}
          anteprima={anteprima}
          sopra
          scegliEtichetta={t('editor.choose')}
          frecciaSempre
          svuota={value ? t('aria.clear_move') : ''}
          apertoIniziale={apertoIniziale}
          avviso={value && mossaNonCalcolata(value) ? <SegnalinoNonCalcolata tipo="move" margine={false} /> : null}
          piede={value && mossaNonCalcolata(value) ? <BadgeNonCalcolata tipo="move" intero /> : null}
        />
      </div>
      {moveDetails && (
        <>
          <span className="sr-only">{t(`editor.cat_${moveDetails.category}`)}</span>
          <span className="text-sm font-medium tabular-nums text-gray-200 text-center w-[34px] shrink-0">
            {displayBP && displayBP > 0 ? displayBP : '—'}
          </span>
          <BadgeTipo nome={nomeTipo(displayType)} colore={TYPE_COLORS[TYPE_NAMES[displayType]] || 'bg-gray-600 text-white'} />
        </>
      )}
    </div>
  )
}

// ─── ItemSearch ───────────────────────────────────────────────────────────────

const nomeStrumento = (t, i) => t(`items.${i}`, { defaultValue: i.replace(/-/g, ' ') })

export function ItemSearch({ value, onChange }) {
  const { t, i18n } = useTranslation()
  const nc = strumentoNonCalcolato(value)
  // Descrizione solo dove la traduzione esiste: mai un testo di ripiego.
  const descrizione = (i) => i18n.exists(`items_desc.${i}`) ? t(`items_desc.${i}`) : undefined
  // Come prima: dal secondo carattere, venti risultati al massimo.
  const filtra = (q) => q.length >= 2
    ? ALL_ITEMS.filter(i => corrisponde(i, q.toLowerCase(), 'items')).slice(0, 20)
        .map(i => ({ chiave: i, etichetta: nomeStrumento(t, i), descrizione: descrizione(i) }))
    : value ? [{ chiave: value, etichetta: nomeStrumento(t, value), descrizione: descrizione(value) }] : [] // a campo vuoto resta visibile lo strumento scelto, come nel mockup
  return (
    <div className="relative">
      <ScegliChip
        icona={<IconaStrumento />}
        nome={t('aria.item')}
        valore={value ? nomeStrumento(t, value) : t('aria.item')}
        selezionato={value}
        onScegli={onChange}
        filtra={filtra}
        suggerimento={t('ui.search_item')}
        extra={value ? 'pr-9' : ''}
        avviso={nc ? <SegnalinoNonCalcolata tipo="item" margine={false} /> : null}
        piede={nc ? <BadgeNonCalcolata tipo="item" intero /> : null}
      />
      {value && (
        <button
          type="button"
          aria-label={t('aria.clear_item')}
          onClick={() => onChange(null)}
          /* 24×24, minimo di WCAG 2.5.8. */
          className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-gray-400 hover:text-white text-xs font-medium focus:outline-none"
        >
          ✕
        </button>
      )}
    </div>
  )
}

// ─── AbilitySelect ────────────────────────────────────────────────────────────

export function AbilitySelect({ specie, value, abilities, onChange, flags = {}, onFlagChange, attivata = false }) {
  const { t, i18n } = useTranslation()
  const options = abilities && abilities.length > 0 ? abilities : (value ? [value] : [])
  const nc = abilitaNonCalcolata(value)
  const flag = value && onFlagChange ? flagLevetta(normalizeAbilityKey(value)) : null
  const chiave = (a) => a.toLowerCase().replace(/ /g, '-')
  const etichetta = (a) => t(`abilities.${chiave(a)}`, { defaultValue: a.replace(/-/g, ' ') })
  // Descrizione solo dove la traduzione esiste: mai un testo di ripiego.
  const descrizione = (a) => i18n.exists(`abilities_desc.${chiave(a)}`) ? t(`abilities_desc.${chiave(a)}`) : undefined
  return (
    <ScegliChip
      icona={<IconaAbilita />}
      nome={t('aria.ability')}
      titolo={specie ? t('editor.ability_of', { name: specie }) : null}
      valore={value ? etichetta(value) : ''}
      opzioni={options.map(a => ({ chiave: a, etichetta: etichetta(a), descrizione: descrizione(a) }))}
      selezionato={value}
      onScegli={onChange}
      extra={flag ? 'pr-12' : attivata ? 'pr-[4.5rem]' : ''}
      avviso={nc ? <SegnalinoNonCalcolata tipo="ability" margine={false} /> : null}
      destra={attivata ? <span className="mr-3 mt-1.5 inline-flex h-6 items-center rounded-md border border-green-400/50 bg-green-400/15 px-2 text-xs font-medium text-green-300">{t('editor.ability_active')}</span> : flag ? <LevettaAbilita nome={etichetta(value)} acceso={!!flags[flag]} onToggle={() => onFlagChange(flag, !flags[flag])} /> : null}
      piede={nc ? <BadgeNonCalcolata tipo="ability" intero /> : null}
    />
  )
}
