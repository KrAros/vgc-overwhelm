// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useState, lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import useCalcStore from '../../store/useCalcStore'
import { parseShowdownPaste, teamToShowdown, findMoveKey } from '../../utils/showdownIO'
import pokemonData from '../../data/pokemon.json'
import { PRESETS_BY_SLUG } from '../../data/metaPresets'

// Si scarica solo al clic, per tenere il bundle d'ingresso sotto la soglia (sessione E).
const ConfermaSvuota = lazy(() => import('../ConfermaSvuota.jsx'))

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

// emptyPokemon non è esportato dallo store: stessi campi di default.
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

/**
 * Intestazione dell'editor di un team: titolo, Importa / Esporta / Cancella e
 * il pannello d'import. Prima stavano nella barra dei modificatori, con il
 * pannello sotto la barra (S3). Ogni azione agisce solo su `team`.
 */
export default function AzioniTeam({ team }) {
  const { t } = useTranslation()
  const n = team === 'team1' ? 1 : 2
  const nome = `Team ${n}`
  const modo = team === 'team1' ? 'import1' : 'import2'
  const squadra = useCalcStore(s => s[team])
  const setTeam = useCalcStore(s => s.setTeam)
  const richiestaImport = useCalcStore(s => s.richiestaImport)

  const [aperto, setAperto]         = useState(false)
  const [pasteText, setPasteText]   = useState('')
  const [warnings, setWarnings]     = useState([])
  const [feedback, setFeedback]     = useState('')
  const [daSvuotare, setDaSvuotare] = useState(false)
  // Tab dentro il pannello import: 'showdown' | 'names'
  const [importTab, setImportTab]   = useState('showdown')
  const [namesText, setNamesText]   = useState('')
  const [namesResults, setNamesResults] = useState([])

  const flash = (msg) => { setFeedback(msg); setTimeout(() => setFeedback(''), 2500) }

  function apri(si) {
    setAperto(si)
    setWarnings([])
    setNamesResults([])
    setImportTab('showdown')
  }

  // La matrice vuota chiede di aprire Importa di un team: si apre (senza richiudere)
  // cambiando lo stato durante il render, come React consiglia quando dipende dallo store.
  const [tsImport, setTsImport] = useState(null)
  if (richiestaImport && richiestaImport.ts !== tsImport) {
    setTsImport(richiestaImport.ts)
    if (richiestaImport.mode === modo) apri(true)
  }

  // ── Import Showdown ──────────────────────────────────────────────────────
  function handleImport() {
    const { pokemon, warnings: w } = parseShowdownPaste(pasteText)
    setWarnings(w)
    if (pokemon.length === 0) return
    const slots = Array(6).fill(null).map((_, i) => pokemon[i] || null)
    setTeam(team, slots)
    flash(t('ui.team_imported', { count: pokemon.length, n }))
    if (w.length === 0) setAperto(false)
  }

  // ── Import da nomi ───────────────────────────────────────────────────────
  // Per ogni nome: slug trovato con preset → primo preset; senza preset → solo
  // la specie; non trovato → segnalato.
  function handleImportNames() {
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
    setTeam(team, slots)
  }

  // ── Export / Svuota ──────────────────────────────────────────────────────
  function handleExport() {
    const paste = teamToShowdown(squadra)
    if (!paste) return
    navigator.clipboard.writeText(paste).then(() => flash(t('ui.team_copied', { n })))
  }

  const quanti = squadra.filter(s => s?.key).length

  function handleReset() {
    setTeam(team, Array(6).fill(null))
    flash(t('ui.team_cleared', { n }))
  }

  // Svuotare è distruttivo e non si annulla: se la squadra ha Pokémon si chiede
  // conferma nominando squadra e quanti se ne perdono; vuota, si svuota e basta.
  function richiediSvuota() {
    if (quanti === 0) handleReset()
    else setDaSvuotare(true)
  }

  // 28 px col puntatore, 44 px sul telefono (bersaglio di tocco).
  const chip = 'inline-flex items-center min-h-7 max-[721px]:min-h-11 px-3 rounded-lg border text-xs transition-colors'
  const chipNormale = `${chip} border-gray-600/60 text-gray-300 hover:bg-gray-800`
  const chipPiccolo = 'text-xs px-3 py-1 max-[721px]:min-h-11 rounded'

  return (
    <>
      <div className="flex flex-wrap items-center gap-1 max-[721px]:gap-2 px-3 py-2 border-b border-gray-700">
        <h3 className="text-sm font-medium text-gray-100">{t('ui.editor_title', { n })}</h3>
        {feedback && <span className="text-xs text-green-400">{feedback}</span>}
        {/* Sul telefono i tre pulsanti vanno a capo insieme, non uno solo. */}
        <span className="flex-1 max-[721px]:basis-full" />
        <button type="button" aria-label={`${t('ui.import')} ${nome}`} aria-expanded={aperto}
          onClick={() => apri(!aperto)}
          className={aperto ? `${chip} border-teal-600 bg-teal-800 text-teal-200` : chipNormale}>
          {t('ui.import')}
        </button>
        <button type="button" aria-label={`${t('ui.export')} ${nome}`} onClick={handleExport} className={chipNormale}>
          {t('ui.export')}
        </button>
        <button type="button" aria-label={`${t('ui.clear')} ${nome}`} onClick={richiediSvuota}
          className={`${chip} border-red-900/40 text-red-400 hover:bg-red-950/40`}>
          {t('ui.clear')}
        </button>
      </div>

      {/* ── Pannello import, dentro l'editor del team che riempie ── */}
      {aperto && (
        <div className="p-3 border-b border-gray-700">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs text-gray-400 uppercase tracking-[0.15em] font-semibold">
              {t('ui.import_panel_title', { n })}
            </span>
            <button type="button" aria-label={t('ui.close')} onClick={() => setAperto(false)}
              className="text-xs text-gray-400 hover:text-gray-300 px-2 max-[721px]:min-h-11 max-[721px]:min-w-11">✕</button>
          </div>

          {/* Tab Showdown / Solo nomi */}
          <div className="flex gap-1 mb-2">
            {['showdown', 'names'].map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => { setImportTab(tab); setNamesResults([]) }}
                className={`${chipPiccolo} border transition-colors ${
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
              <label htmlFor={`incolla-showdown-${team}`} className="mb-1 block text-xs text-gray-400">{t('ui.import_label_paste')}</label>
              <textarea
                id={`incolla-showdown-${team}`}
                autoFocus
                className="w-full h-52 bg-gray-800 text-gray-200 text-xs font-mono p-2 rounded border border-gray-700 resize-y focus:border-teal-500"
                placeholder={t('ui.import_paste')}
                value={pasteText}
                onChange={e => setPasteText(e.target.value)}
              />
              <div className="flex gap-2 mt-2 items-center flex-wrap">
                <button type="button" onClick={handleImport}
                  className={`${chipPiccolo} bg-teal-700 hover:bg-teal-600 text-white`}>
                  ✔ {t('ui.import')}
                </button>
                <button type="button" onClick={() => setAperto(false)}
                  className={`${chipPiccolo} bg-gray-700 hover:bg-gray-600 text-gray-300`}>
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
              <label htmlFor={`incolla-nomi-${team}`} className="mb-1 block text-xs text-gray-400">{t('ui.import_label_names')}</label>
              <textarea
                id={`incolla-nomi-${team}`}
                autoFocus
                className="w-full h-36 bg-gray-800 text-gray-200 text-xs font-mono p-2 rounded border border-gray-700 resize-y focus:border-teal-500"
                placeholder={t('ui.import_names_placeholder')}
                value={namesText}
                onChange={e => { setNamesText(e.target.value); setNamesResults([]) }}
              />
              <div className="flex gap-2 mt-2 items-center flex-wrap">
                <button type="button" onClick={handleImportNames}
                  className={`${chipPiccolo} bg-teal-700 hover:bg-teal-600 text-white`}>
                  {t('ui.import_names_do')}
                </button>
                <button type="button" onClick={() => setAperto(false)}
                  className={`${chipPiccolo} bg-gray-700 hover:bg-gray-600 text-gray-300`}>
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
            num={n}
            quanti={quanti}
            onAnnulla={() => setDaSvuotare(false)}
            onConferma={() => { handleReset(); setDaSvuotare(false) }}
          />
        </Suspense>
      )}
    </>
  )
}
