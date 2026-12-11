// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { lazy, Suspense, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import useCalcStore from '../../store/useCalcStore'
import { parseShowdownPaste, teamToShowdown, findMoveKey } from '../../utils/showdownIO'
import pokemonData from '../../data/pokemon.json'
import { PRESETS_BY_SLUG } from '../../data/metaPresets'
import { salvaSquadra } from '../../lib/libreriaTeam.js'
import IconaAzione from './IconaAzione.jsx'
import ConfermaModale from '../ConfermaModale.jsx'
import { ICONE, AZIONE_CON_TESTO, bottoneAnnulla, bottonePrincipale } from './barraAzioni.js'

// Stessa finestra dell'intestazione della pagina, caricata solo al clic.
const TeamLibraryModal = lazy(() => import('../TeamLibraryModal.jsx'))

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
 * Intestazione dell'editor di un team: titolo, Importa / Esporta / Salva team /
 * Svuota, con i pannelli d'import e di salvataggio. Prima stavano nella barra dei modificatori, con il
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
  const [daSvuotare, setDaSvuotare] = useState(false)
  // Tab dentro il pannello import: 'showdown' | 'names'
  const [importTab, setImportTab]   = useState('showdown')
  const [namesText, setNamesText]   = useState('')
  const [namesResults, setNamesResults] = useState([])
  // Salvataggio nella Libreria team: null = chiuso, altrimenti il nome in scrittura.
  const [nomeSalva, setNomeSalva]   = useState(null)
  const [erroreSalva, setErroreSalva] = useState('')
  const bottoneSalva = useRef(null)
  const bottoneImporta = useRef(null)
  const [libreria, setLibreria]     = useState(false)

  const mostraAvviso = useCalcStore(s => s.mostraAvviso)

  function apri(si) {
    setAperto(si)
    setWarnings([])
    setNamesResults([])
    setImportTab('showdown')
    if (si) setNomeSalva(null)
  }

  function apriSalva() {
    setNomeSalva(nomeSalva === null ? '' : null)
    setErroreSalva('')
    setAperto(false)
    setDaSvuotare(false)
  }

  function chiudiImport() {
    setAperto(false)
    bottoneImporta.current?.focus()
  }

  function chiudiSalva() {
    setNomeSalva(null)
    bottoneSalva.current?.focus()
  }

  function handleSalva(e) {
    e.preventDefault()
    const { errore } = salvaSquadra(squadra, nomeSalva)
    if (errore) { setErroreSalva(t(errore)); return }
    chiudiSalva()
    mostraAvviso(t('ui.team_saved', { n }))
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
    mostraAvviso(t('ui.team_imported', { count: pokemon.length, n }))
    setAperto(false)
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
    navigator.clipboard.writeText(paste).then(() => mostraAvviso(t('ui.team_copied', { n })))
  }

  const quanti = squadra.filter(s => s?.key).length
  const salvaAperto = nomeSalva !== null && quanti > 0

  function handleReset() {
    setTeam(team, Array(6).fill(null))
    mostraAvviso(t('ui.team_cleared', { n }))
  }

  // `chip` condiviso (index.css): 28 px col puntatore, 44 px sul telefono (bersaglio di tocco).
  // Le azioni in testa invece sono come la barra dello slot: senza bordo, icona e testo.
  // Margine stretto ai lati: sono cinque e devono stare accanto al titolo a 1280 px.
  const azione = `${AZIONE_CON_TESTO} px-2! hover:bg-gray-700 hover:text-gray-100`
  const chip = 'chip min-h-7 max-[721px]:min-h-11'
  // Bottoni dei pannelli (salva e import): stessa misura, cambia solo il colore.

  return (
    <>
      {/* Riga `.edh` del mockup: niente fascia né bordo, il margine lo dà la card dell'editor. */}
      <div className="@container flex flex-wrap items-center gap-1 max-[721px]:gap-2">
        <h3 className="text-sm font-medium text-gray-100">{t('ui.editor_title', { n })}</h3>
        {/* Sul telefono i tre pulsanti vanno a capo insieme, non uno solo. */}
        <span className="flex-1 max-[721px]:basis-full" />
        {/* Ambra come «Set personali» dello slot: apre una finestra. */}
        <button type="button" aria-label={t('ui.team_library')} onClick={() => setLibreria(true)} className={`${azione} text-amber-300`}>
          <IconaAzione d={ICONE.libreria} />
          {t('ui.library')}
        </button>
        <button type="button" ref={bottoneImporta} aria-label={`${t('ui.import')} ${nome}`} aria-expanded={aperto}
          onClick={() => apri(!aperto)}
          className={`${azione} ${aperto ? 'bg-brace/15 text-brace' : 'text-gray-400'}`}>
          <IconaAzione d={ICONE.importa} />
          {t('ui.import')}
        </button>
        <button type="button" aria-label={`${t('ui.export')} ${nome}`} onClick={handleExport} className={`${azione} text-gray-400`}>
          <IconaAzione d={ICONE.esporta} />
          {t('ui.export')}
        </button>
        <button type="button" ref={bottoneSalva} aria-label={t(`ui.team_library_save_t${n}`)} aria-expanded={salvaAperto}
          onClick={apriSalva} disabled={quanti === 0}
          className={`${azione} disabled:cursor-not-allowed disabled:text-gray-600 disabled:hover:bg-transparent ${salvaAperto ? 'bg-brace/15 text-brace' : 'text-gray-400'}`}>
          <IconaAzione d={ICONE.salva} />
          {t('ui.save')}
        </button>
        {/* Separatore e Svuota insieme: andando a capo non restano divisi. */}
        <span className="flex items-center">
        <span className="mx-2 h-[22px] w-px bg-gray-700 @max-[35rem]:hidden" aria-hidden="true" />
        {/* Come «Elimina» dello slot: rosso, spento se non c'è niente da togliere. */}
        <button type="button" aria-label={t('ui.clear_named', { n })} onClick={() => { setNomeSalva(null); setDaSvuotare(true) }}
          disabled={quanti === 0}
          className={`${azione.replace('hover:bg-gray-700 hover:text-gray-100', '')} text-red-400 hover:bg-red-950/50 hover:text-red-300 disabled:cursor-not-allowed disabled:text-gray-600 disabled:hover:bg-transparent`}>
          <IconaAzione d={ICONE.cestino} />
          {t('ui.clear')}
        </button>
        </span>
      </div>

      {/* Intestazione con ✕ come il pannello d'import; i due bottoni hanno la stessa misura. */}
      {libreria && (
        <Suspense fallback={null}>
          <TeamLibraryModal team={team} onClose={() => setLibreria(false)} setTeam={setTeam} />
        </Suspense>
      )}

      {salvaAperto && (
        <form onSubmit={handleSalva} onKeyDown={(e) => { if (e.key === 'Escape') chiudiSalva() }}
          className="rounded-lg border border-line p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-gray-100">{t(`ui.team_library_save_t${n}`)}</span>
            <button type="button" aria-label={t('ui.close')} onClick={chiudiSalva}
              className="text-xs text-gray-400 hover:text-gray-300 px-2 max-[721px]:min-h-11 max-[721px]:min-w-11">✕</button>
          </div>
          <label htmlFor={`salva-${team}`} className="mb-1 block text-xs text-gray-400">{t('ui.team_name')}</label>
          <input id={`salva-${team}`} autoFocus maxLength={40} placeholder={t('ui.team_library_name')}
            value={nomeSalva} onChange={e => { setNomeSalva(e.target.value); setErroreSalva('') }}
            className="h-9 max-[721px]:h-11 w-full bg-gray-800 text-gray-200 text-xs rounded-lg px-3 border border-gray-600 focus:border-brace placeholder-gray-400" />
          {erroreSalva && <p role="alert" className="mt-1 text-xs text-red-400">{erroreSalva}</p>}
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={chiudiSalva} className={bottoneAnnulla}>
              {t('ui.cancel')}
            </button>
            <button type="submit" className={bottonePrincipale}>
              {t('ui.save')}
            </button>
          </div>
        </form>
      )}

      {daSvuotare && quanti > 0 && (
        <ConfermaModale
          titolo={t('ui.clear_confirm_title', { n })}
          testo={t('ui.clear_confirm_body', { count: quanti })}
          azione={t('ui.clear_confirm_action', { n })}
          onAnnulla={() => setDaSvuotare(false)}
          onConferma={() => { setDaSvuotare(false); handleReset() }}
        />
      )}

      {/* Gli avvisi dell'import restano in vista anche a pannello chiuso. */}
      {warnings.length > 0 && (
        <div role="status" className="flex flex-wrap gap-x-3 gap-y-1">
          {warnings.map((w, i) => (
            <span key={i} className="text-xs text-yellow-400">⚠ {w}</span>
          ))}
        </div>
      )}

      {/* ── Pannello import, dentro l'editor del team che riempie ── */}
      {aperto && (
        <div onKeyDown={(e) => { if (e.key === 'Escape') chiudiImport() }} className="rounded-lg border border-line p-3">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs text-gray-400">
              {t('ui.import_panel_title', { n })}
            </span>
            <button type="button" aria-label={t('ui.close')} onClick={chiudiImport}
              className="text-xs text-gray-400 hover:text-gray-300 px-2 max-[721px]:min-h-11 max-[721px]:min-w-11">✕</button>
          </div>

          {/* Tab Showdown / Solo nomi */}
          <div className="flex gap-1 mb-2">
            {['showdown', 'names'].map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => { setImportTab(tab); setNamesResults([]) }}
                // Aspetto del chip condiviso; la scelta come il chip attivo (rilievo e linea più chiara).
                className={`${chip} ${importTab === tab ? 'bg-gray-800 border-line2 text-gray-100' : ''}`}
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
                className="w-full h-52 bg-gray-800 text-gray-200 text-xs font-mono p-2 rounded-lg border border-gray-700 resize-y focus:border-brace"
                placeholder={t('ui.import_paste')}
                value={pasteText}
                onChange={e => setPasteText(e.target.value)}
              />
              <div className="mt-3 flex justify-end gap-2">
                <button type="button" onClick={chiudiImport}
                  className={bottoneAnnulla}>
                  {t('ui.cancel')}
                </button>
                <button type="button" onClick={handleImport}
                  className={bottonePrincipale}>
                  {t('ui.import')}
                </button>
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
                className="w-full h-36 bg-gray-800 text-gray-200 text-xs font-mono p-2 rounded-lg border border-gray-700 resize-y focus:border-brace"
                placeholder={t('ui.import_names_placeholder')}
                value={namesText}
                onChange={e => { setNamesText(e.target.value); setNamesResults([]) }}
              />
              <div className="mt-3 flex justify-end gap-2">
                <button type="button" onClick={chiudiImport}
                  className={bottoneAnnulla}>
                  {t('ui.cancel')}
                </button>
                <button type="button" onClick={handleImportNames}
                  className={bottonePrincipale}>
                  {t('ui.import_names_do')}
                </button>
              </div>

              {/* Riepilogo risultati lookup */}
              {namesResults.length > 0 && (
                <div className="mt-3 space-y-1">
                  {namesResults.map((r, i) => {
                    const icon =
                      r.status === 'preset'   ? '✓' :
                      r.status === 'stat'     ? '!' : '✕'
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

    </>
  )
}
