// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useState } from 'react'
import { STAT_NAMES } from '../../utils/statCalc'
import pokemonData from '../../data/pokemon.json'
import movesData   from '../../data/moves.json'
import useCalcStore from '../../store/useCalcStore'
import { NATURES, NATURE_MODIFIERS } from '../../data/natures.js'
import { TYPE_NAMES, TYPE_COLORS } from '../../data/typeChart.js'
import { spriteUrl, fallbackSpriteUrl } from '../../utils/sprite'
import { normalizeAbilityKey } from '../../data/abilityEffects.js'
import { MAX_SP_TOTAL, MAX_SP_PER_STAT } from '../../lib/rules.js'
import { statoContatoreSP } from '../../lib/contatoreSP.js'




import PresetSelect, { CustomSetModal } from './PresetSelect.jsx'
import StatRow from './StatRow.jsx'
import StatusSelect from './StatusSelect.jsx'
import BarraPS from './BarraPS.jsx'
import { nomeCompleto } from '../../utils/nomiPokemon.js'
import { PokemonSearch, MoveSearch, ItemSearch, AbilitySelect } from './SearchSelects.jsx'
import ScegliChip from './ScegliChip.jsx'
import { IconaNatura } from './iconeChip.jsx'
import { useTranslation } from 'react-i18next'
import AbilityFlags from './AbilityFlags.jsx'
import { psMassimi, psCorrenti } from '../../lib/psSlot.js'
import { teamToShowdown } from '../../utils/showdownIO.js'
import { ImportModal, DuplicateModal } from './Modals.jsx'

// ─── PokemonPanel ─────────────────────────────────────────────────────────────

export default function PokemonPanel({ team, index, tailwindActive = false }) {
  const { t } = useTranslation()
  const etichettaNatura = (n) => {
    const STAT_LABELS = ['', 'Atk', 'Def', 'SpA', 'SpD', 'Spe']
    const mod = NATURE_MODIFIERS[n]
    const nome = t(`natures.${n}`, { defaultValue: n.charAt(0).toUpperCase() + n.slice(1) })
    return mod && mod[0] !== 0 ? `${nome} (+${STAT_LABELS[mod[0]]}, -${STAT_LABELS[mod[1]]})` : nome
  }
  const pokemon        = useCalcStore(s => s[team][index])
  const level          = useCalcStore(s => s.level)
  const setPokemon     = useCalcStore(s => s.setPokemon)
  const setNature      = useCalcStore(s => s.setNature)
  const setStatus      = useCalcStore(s => s.setStatus)
  const setPS          = useCalcStore(s => s.setPS)
  const setSPs         = useCalcStore(s => s.setSPs)
  const setMove        = useCalcStore(s => s.setMove)
  const setBoost       = useCalcStore(s => s.setBoost)
  const setItem        = useCalcStore(s => s.setItem)
  const setAbility     = useCalcStore(s => s.setAbility)
  const setAbilityFlag       = useCalcStore(s => s.setAbilityFlag)
  const setLastRespectsKOs   = useCalcStore(s => s.setLastRespectsKOs)
  const setColpiScelti       = useCalcStore(s => s.setColpiScelti)
  const setDoubleTarget = useCalcStore(s => s.setDoubleTarget)
  const weather        = useCalcStore(s => s.weather)
  const terrain        = useCalcStore(s => s.terrain)

  const [showImport,     setShowImport]     = useState(false)
  const [showDuplicate,  setShowDuplicate]  = useState(false)
  const [exportCopied,   setExportCopied]   = useState(false)
  const [showCustomModal, setShowCustomModal] = useState(false)
  const [confermaElimina, setConfermaElimina] = useState(false)
  const [customRev,      setCustomRev]      = useState(0)

  const data         = pokemonData[pokemon?.key]
  const sps          = pokemon?.sps || [0,0,0,0,0,0]
  const nature       = pokemon?.nature || null
  const item         = pokemon?.item || null
  const ability      = pokemon?.ability || null
  const status       = pokemon?.status || null
  // I punti salute. `psCorrenti` traduce anche le vecchie levette, così una
  // squadra salvata prima che questo campo esistesse si apre mostrando lo
  // stato che descriveva invece di mostrare vita piena e calcolarne un'altra.
  const psMax        = psMassimi(pokemon, level)
  const ps           = psCorrenti(pokemon, psMax)
  const abilityFlags     = pokemon?.abilityFlags || {}
  const lastRespectsKOs  = pokemon?.lastRespectsKOs ?? 0
  const hasLastRespects  = pokemon?.moves?.some(m => m === 'last respects')

  // ─── COLPI MULTIPLI ────────────────────────────────────────────────────────
  //
  // L'intervallo è quello della mossa, non un numero deciso qui: viene da
  // `colpi` in moves.json, che `gen-flag-dati.mjs` trascrive da `hitRange` del
  // vendor.
  //
  // Quando lo slot porta DUE mosse multi-colpo con intervalli diversi — per
  // dire Infestazione (1-10) e Semitraglia (2-5) — il selettore è uno
  // solo e copre l'unione, e il motore taglia poi sull'intervallo della mossa
  // che sta calcolando. È un confine dichiarato, non un caso dimenticato: un
  // selettore per mossa vorrebbe dire quattro contatori nell'editor, e i set
  // con due mosse multi-colpo di intervallo diverso sono rari (chi ha Abilità
  // Multipla le porta tutte a 2-5).
  const intervalliColpi = (pokemon?.moves || [])
    .map(m => (m && !movesData[m]?.potenzaCrescente) ? movesData[m]?.colpi : null)
    .filter(Boolean)
  const haColpiMultipli = intervalliColpi.length > 0
  const colpiMin = haColpiMultipli ? Math.min(...intervalliColpi.map(c => c[0])) : 1
  const colpiMax = haColpiMultipli ? Math.max(...intervalliColpi.map(c => c[1])) : 1
  // Abilità Multipla inchioda al massimo: il selettore lo mostra invece di
  // lasciar credere che si possa scegliere.
  const abilitaMultipla = normalizeAbilityKey(ability) === 'skill-link'
  const colpiScelti = abilitaMultipla ? colpiMax : (pokemon?.colpiScelti ?? colpiMax)
  const total        = sps.reduce((a,b) => a+b, 0)
  const remaining    = MAX_SP_TOTAL - total

  const opponentTeam = useCalcStore(s => s[team === 'team1' ? 'team2' : 'team1'])
  const opponentHasIntimidateActive = opponentTeam.some(
    p => p?.ability?.toLowerCase() === 'intimidate' && p?.abilityFlags?.intimidateActive
  )

  const boostFields = [null,'atkBoost','defBoost','spAtkBoost','spDefBoost','speBoost']

  const handleSp = (i, val) => {
    const newVal = Math.min(MAX_SP_PER_STAT, Math.max(0, val))
    const newSPs = [...sps]
    const diff   = newVal - sps[i]
    if (diff > remaining) return
    newSPs[i] = newVal
    setSPs(team, index, newSPs)
  }

  const handlePokemonChange = (key) => {
    setPokemon(team, index, key)
    const targetData = pokemonData[key]
    if (targetData?.abilities?.length > 0) {
      setAbility(team, index, targetData.abilities[0])
    } else {
      setAbility(team, index, '')
    }
  }

  const handleMoveChange = (mi, m) => {
    setMove(team, index, mi, m)
    // Svuotare una mossa NON tocca il numero di nemici in campo. Scegliere una
    // mossa singola lo fa apposta — dice «questa colpisce uno solo» — ma
    // toglierla non dice niente sull'area, e cambiare una condizione di campo
    // premendo una X sarebbe un effetto invisibile a chi la preme.
    if (!m) return
    const isSpread = movesData[m]?.spread === true
    setDoubleTarget(isSpread)
  }

  /**
   * ─── ESPORTA UN POKÉMON, CON IL SERIALIZZATORE DELLA SQUADRA ─────────────
   *
   * `slotToShowdown` era la seconda copia, e scriveva gli SP GREZZI sotto
   * l'etichetta `EVs:`: un set con 32 SP in Attacco usciva come «EVs: 32 Atk»
   * invece di «252 Atk», quindi quel testo incollato in Showdown dava un
   * Pokémon quasi senza investimento.
   *
   * Misurato su 400 slot prima di sostituirlo: i due testi differiscono in
   * **320 casi su 400, e sempre e solo sulla riga `EVs:`**. Nome, abilità,
   * natura, strumento e mosse coincidevano già. Gli 80 che concordavano sono
   * quelli senza SP investiti, dove la riga non viene scritta.
   */
  const handleExport = () => {
    const paste = teamToShowdown([pokemon])
    if (!paste) return
    navigator.clipboard.writeText(paste).then(() => {
      setExportCopied(true)
      setTimeout(() => setExportCopied(false), 2000)
    })
  }

  // ── Importa: toggle textarea inline
  const handleImport = () => {
    setShowImport(v => !v)
    setShowDuplicate(false)
  }

  // ── Duplica: logica gestita da DuplicateModal
  const handleDuplicate = () => {
    setShowDuplicate(v => !v)
    setShowImport(false)
  }

  return (
    <div className="p-3">
      {/* Barra bottoni — sempre visibile. Duplica/Esporta/Elimina disabilitati se slot vuoto */}
      {/* `gap-2.5` invece di `gap-1.5`: da 6 a 10 px fra i bottoni.
          Segnalato guardando l'app — «Duplica ed Esporta si toccano». Non è
          un difetto misurabile: passano WCAG 2.5.8, perché la norma chiede
          se si riesce a colpirli e non se sembrano stretti. Le due domande
          sono diverse, e per la seconda l'unico strumento è l'occhio. */}
      <div className="flex justify-end gap-2.5 mb-2.5 text-xs">

            {/* Salva Custom Set — visibile solo se c'è un Pokémon nello slot */}
            {data && (
              <button
                type="button"
                onClick={() => setShowCustomModal(true)}
                className="flex items-center justify-center gap-1 px-2.5 py-1 rounded border transition bg-amber-900/30 hover:bg-amber-900/60 text-amber-300 border-amber-700/40"
                title={t('editor.manage_custom_sets')}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                <span>{t('editor.manage_custom_sets')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={data ? handleDuplicate : undefined}
              disabled={!data}
              className={`flex items-center justify-center gap-1 w-20 py-1 rounded border transition ${
                !data ? 'bg-gray-800/40 border-gray-700/20 text-gray-400 cursor-not-allowed'
                : showDuplicate ? 'bg-teal-800 border-teal-600 text-teal-200'
                : 'bg-gray-700/60 hover:bg-gray-700 text-gray-300 border-gray-600/40'
              }`}
              title={t("editor.duplicate_pokemon")}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
              </svg>
              <span>{t("editor.duplicate")}</span>
            </button>

            <button
              type="button"
              onClick={data ? handleExport : undefined}
              disabled={!data}
              className={`flex items-center justify-center gap-1 w-20 py-1 rounded border transition ${
                !data ? 'bg-gray-800/40 border-gray-700/20 text-gray-400 cursor-not-allowed'
                : exportCopied ? 'bg-green-800 border-green-600 text-green-200'
                : 'bg-gray-700/60 hover:bg-gray-700 text-gray-300 border-gray-600/40'
              }`}
              title={t("editor.export_showdown")}
            >
              {!exportCopied && (
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
              )}
              <span>{exportCopied ? t('ui.copied') : t('ui.export')}</span>
            </button>

            <button
              type="button"
              onClick={handleImport}
              className={`flex items-center justify-center gap-1 w-20 py-1 rounded border transition ${
                showImport
                  ? 'bg-teal-800 border-teal-600 text-teal-200'
                  : 'bg-gray-700/60 hover:bg-gray-700 text-gray-300 border-gray-600/40'
              }`}
              title={t("editor.import_showdown")}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>{t("ui.import")}</span>
            </button>

            <button
              type="button"
              onClick={data ? () => setConfermaElimina(true) : undefined}
              disabled={!data}
              className={`flex items-center justify-center gap-1 w-20 py-1 rounded border transition ${
                !data ? 'bg-gray-800/40 border-gray-700/20 text-gray-400 cursor-not-allowed'
                : 'bg-red-950/30 hover:bg-red-900/50 text-red-400 hover:text-red-300 border-red-900/30'
              }`}
              title={t("editor.delete_pokemon")}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <span>{t("ui.delete")}</span>
            </button>
          </div>

      {/* Eliminare è distruttivo: la conferma nomina il Pokémon e il verbo, e il
          focus parte su Annulla. Esc annulla. */}
      {confermaElimina && data && (
        <div
          role="group"
          aria-label={t('editor.delete_pokemon')}
          onKeyDown={(e) => { if (e.key === 'Escape') setConfermaElimina(false) }}
          className="mb-2.5 flex flex-wrap items-center justify-end gap-2 rounded-lg border border-red-900/40 bg-red-950/30 px-3 py-2 text-xs text-red-200"
        >
          <span className="mr-auto">{t('editor.delete_ask', { name: nomeCompleto(pokemon.key) })}</span>
          <button
            type="button"
            autoFocus
            onClick={() => setConfermaElimina(false)}
            className="h-9 rounded-full bg-gray-700 px-4 text-gray-100 hover:bg-gray-600 focus-visible:outline-2 focus-visible:outline-teal-400"
          >
            {t('ui.cancel')}
          </button>
          <button
            type="button"
            onClick={() => { setConfermaElimina(false); setPokemon(team, index, ''); setAbility(team, index, '') }}
            className="h-9 rounded-full bg-red-700 px-4 font-semibold text-white hover:bg-red-600 focus-visible:outline-2 focus-visible:outline-white"
          >
            {t('editor.delete_named', { name: nomeCompleto(pokemon.key) })}
          </button>
        </div>
      )}

      {/* Pannelli inline: Importa / Duplica */}
      {showImport && (
        <ImportModal team={team} index={index} onClose={() => setShowImport(false)} />
      )}
      {showDuplicate && data && (
        <DuplicateModal team={team} sourceIndex={index} onClose={() => setShowDuplicate(false)} />
      )}
      {showCustomModal && data && pokemon?.key && (
        <CustomSetModal
          slug={pokemon.key}
          currentSlot={pokemon}
          onClose={() => setShowCustomModal(false)}
          onChanged={() => setCustomRev(r => r + 1)}
        />
      )}

      <div className="flex gap-3 mb-3">
        {data && (
          <div className="flex shrink-0 flex-col items-center gap-2">
            <img
              src={spriteUrl(pokemon.key)}
              alt={pokemon.key}
              className="w-16 h-16 object-contain"
              onError={e => {
                const fb = fallbackSpriteUrl(pokemon.key)
                if (fb && e.target.src !== fb) { e.target.src = fb } else { e.target.style.display = 'none' }
              }}
            />
            {/* Badge tutti della stessa misura (88 px: «COLEOTTERO» è il nome
                più lungo), sotto lo sprite e non accanto alla ricerca. */}
            {data?.type?.map(typeId => {
              const typeName = TYPE_NAMES[typeId]
              return (
                <span
                  key={typeId}
                  className={`inline-flex h-5 w-[88px] items-center justify-center rounded text-xs font-semibold uppercase shadow-sm ${
                    TYPE_COLORS[typeName] || 'bg-gray-600 text-white'
                  }`}
                >
                  {t(`types.${typeName}`, { defaultValue: typeName })}
                </span>
              )
            })}
          </div>
        )}
        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          {/* `flex-wrap` solo sotto `sm`: la tendina del set va a capo, i badge
              dei tipi restano accanto alla ricerca. `order-last` serve a questo
              — senza, sarebbero i badge a finire sulla terza riga.

              A 360 px questa riga stringeva il set a 3-23 px di testo, cioè
              «Set v» delle foto. La ricerca prende un terzo e i badge dei tipi
              non si comprimono: quello che restava era tutto per la tendina. */}
          <div className="flex flex-col gap-2 min-[700px]:max-[1023px]:flex-row min-[1280px]:flex-row">
            {/* Su telefono metà riga invece di un terzo: a 360 px un terzo vale
                78 px e «flutter-mane» ne chiede 98 — è il «Charizard·» delle
                foto. Lo spazio c'è perché in P-2/5 la tendina del set è andata
                a capo, lasciando la prima riga alla ricerca e ai badge. */}
            <div className="min-w-0 min-[700px]:max-[1023px]:flex-[1.2] min-[1280px]:flex-[1.2]">
              <PokemonSearch value={pokemon?.key} onChange={handlePokemonChange} />
            </div>
            {pokemon?.key && (
              <>
                <div className="min-w-0 min-[700px]:max-[1023px]:flex-1 min-[1280px]:flex-1">
                  <PresetSelect team={team} index={index} currentSlug={pokemon?.key} currentSlot={pokemon} externalRev={customRev} />
                </div>
              </>
            )}
          </div>
          {data && (
            /* Su telefono i tre controlli si impilano invece di dividersi la
               riga in tre. A 360 px un terzo vale ~93 px, che meno il padding e
               la freccia lascia 53 px di testo: «Decisa (+Atk, -SpA)» ne chiede
               152 e «Corpo Aureo» 96. Tre colonne non possono funzionare a
               questa larghezza con nessuna dimensione di carattere leggibile —
               misurato su tutte le nature e le abilità, non stimato.

               Una tendina troppo stretta NON si vede col criterio del testo
               tagliato: il browser clippa da sé l'opzione scelta e scrollWidth
               resta uguale a clientWidth. Serve la misura aggiunta in P-2/4. */
            <div className="flex flex-col gap-2 w-full min-[700px]:max-[1023px]:flex-row min-[1280px]:flex-row">
              <div className="min-w-0 min-[700px]:max-[1023px]:flex-auto min-[1280px]:flex-auto">
                <AbilitySelect value={ability} abilities={data?.abilities} onChange={a => setAbility(team, index, a)} flags={abilityFlags} onFlagChange={(flag, val) => setAbilityFlag(team, index, flag, val)} />
              </div>
              <div className="min-w-0 min-[700px]:max-[1023px]:flex-auto min-[1280px]:flex-auto min-[700px]:max-[1023px]:shrink-0 min-[1280px]:shrink-0">
                <ScegliChip
                  icona={<IconaNatura />}
                  nome={t('aria.nature')}
                  valore={nature ? etichettaNatura(nature) : t('ui.nature_neutral')}
                  opzioni={[{ chiave: '', etichetta: t('ui.nature_neutral') }, ...NATURES.map(n => ({ chiave: n, etichetta: etichettaNatura(n) }))]}
                  selezionato={nature || ''}
                  onScegli={n => setNature(team, index, n || null)}
                />
              </div>
              <div className="min-w-0 min-[700px]:max-[1023px]:flex-auto min-[1280px]:flex-auto">
                <ItemSearch value={item} onChange={m => setItem(team, index, m)} />
              </div>
            </div>
          )}
          {data && (
            /* Lo stato: riga sua, mezza larghezza. Il perche' di tutt'e due le
               scelte sta in `StatusSelect.jsx`, con le misure. */
            /* Niente `mt-2`: il contenitore e' gia' `flex flex-col gap-1.5`, e
               una spaziatura in piu' rendeva questa riga piu' staccata di
               tutte le altre. Lo spazio dalla riga di abilita'/natura/strumento
               e' adesso lo stesso che c'e' fra quella e la ricerca sopra. */
            <div className="flex items-center gap-2 w-full h-9">
              {/* Prima i punti salute, poi lo stato: e' la scelta di Simone, e
                  regge da se' — la barra e' il controllo che si guarda per
                  primo quando si legge «quanto e' messo male», e lo stato e'
                  una precisazione. */}
              {/* `h-full` sulle due metà: senza, ognuna prende l'altezza del
                  proprio contenuto e i due controlli finiscono di misura
                  diversa. Con questo la riga la decide il più alto e l'altro
                  ci si allunga. */}
              <div className="min-w-0 flex-1 h-full">
                <BarraPS ps={ps} psMax={psMax} onChange={v => setPS(team, index, v)} />
              </div>
              <div className="shrink-0">
                <StatusSelect value={status} onChange={v => setStatus(team, index, v)} />
              </div>
            </div>
          )}
          {data && ability && (
            <AbilityFlags
              ability={ability}
              moves={pokemon?.moves}
              /* Multiscale e le cinque a vita bassa non hanno piu' una levetta
                 propria: il loro riquadro legge questo numero. */
              ps={ps}
              psMax={psMax}
              flags={abilityFlags}
              opponentHasIntimidateActive={opponentHasIntimidateActive}
              onFlagChange={(flag, val) => setAbilityFlag(team, index, flag, val)}
              weather={weather}
            />
          )}
        </div>
      </div>

      {data && (
        <>
          <div className="mb-2">
            <div className="flex items-center text-xs text-gray-400 mb-1 gap-2">
              <span className="w-8 text-center">{t("report.stat")}</span>
              <span className="w-7 text-center">{t("report.base")}</span>
              <div className="flex-1 flex justify-center items-center gap-1.5">
                <span className="text-gray-400">SP</span>
                {/* Gli SP USATI, non i rimasti: «57/66» si legge al naturale.
                    Il colore dice lo stato (verde pieno, ambra sopra, grigio
                    sotto); il triangolo compare quando non sono 66. */}
                <span className={`font-semibold tabular-nums ${
                  { pieno: 'text-green-400', sopra: 'text-amber-300', sotto: 'text-gray-400' }[statoContatoreSP(total)]
                }`}>
                  {total !== MAX_SP_TOTAL && <span aria-hidden="true">⚠ </span>}
                  {total}/{MAX_SP_TOTAL}
                </span>
              </div>
              <span className="w-8 text-center">{t("report.tot")}</span>
              <span className="w-12 text-center">{t("report.boost")}</span>
              <span className="w-8 text-center">{t("report.mod")}</span>
            </div>
            {STAT_NAMES.map((_, i) => (
              <StatRow
                key={i}
                statIdx={i}
                base={data.stats[i]}
                sp={sps[i]}
                level={level}
                nature={nature}
                boostVal={boostFields[i] ? (pokemon?.[boostFields[i]] || 0) : 0}
                onSpChange={val => handleSp(i, val)}
                onBoostChange={val => boostFields[i] && setBoost(team, index, boostFields[i], val)}
                /* Lo slot intero, perché la colonna «Mod» non guarda più solo
                   il meteo: legge abilità, strumento, stadi e interruttori
                   attraverso `statMostrata`. Passare i singoli pezzi voleva
                   dire aggiungere un parametro a ogni abilità nuova — ed è
                   così che la colonna era rimasta indietro. */
                slot={pokemon}
                weather={weather}
                terrain={terrain}
                tailwindActive={i === 5 && tailwindActive}
                /* Lo stesso booleano che il riquadro usa per Defiant, Contrary
                   e Competitive. Rattled e' la quarta della famiglia, e senza
                   questo la colonna «Mod» era l'unico posto dove non si
                   vedeva. */
                avversarioConIntimidate={opponentHasIntimidateActive}
              />
            ))}
          </div>

          {/* Una colonna su telefono. Misurato: con due colonne ogni cella è
              larga 152 px, ma gli altri elementi (badge del tipo, potenza) ne
              consumano circa 126 e al campo di testo restano 26-50 px — cioè
              «Lanciafia» delle foto. A colonna singola la cella vale 310 px e
              il campo ne prende ~184, che basta a «Lanciafiamme» (95 px).

              Costa altezza: quattro righe invece di due. È lo stesso scambio
              accettato per StatRow e per le celle della matrice — non
              nascondere l'informazione si paga in verticale. */}
          <div className="grid grid-cols-1 min-[700px]:max-[1023px]:grid-cols-2 min-[1280px]:grid-cols-2 gap-1.5 mt-2">
            {[0,1,2,3].map(mi => (
              <MoveSearch
                key={mi}
                value={pokemon?.moves[mi]}
                placeholder={`${t('editor.move_slot')} ${mi+1}`}
                onChange={m => handleMoveChange(mi, m)}
                ability={ability}
                /* Lo slot intero, e non i pezzi: la potenza vera di otto mosse
                   dipende da punti salute, stadi, strumento, stato o contatore
                   degli alleati caduti. Passarne i pezzi vorrebbe dire
                   aggiungere un parametro a ogni mossa nuova — ed e' cosi' che
                   la colonna «Mod» era rimasta indietro. */
                slot={pokemon}
                terreno={terrain}
                avversarioConIntimidate={opponentHasIntimidateActive}
              />
            ))}
          </div>

          {/* Last Respects: contatore alleati KO */}
          {hasLastRespects && (
            <div className="flex items-center gap-2 mt-1.5 px-1 py-1 bg-purple-950/30 border border-purple-800/30 rounded text-xs">
              <span className="text-gray-400 shrink-0">{t("editor.last_respects_allies")}</span>
              <div className="flex gap-1">
                {[0,1,2,3].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setLastRespectsKOs(team, index, n)}
                    className={`w-5 h-5 rounded text-[10px] font-bold transition-colors ${
                      lastRespectsKOs === n ? 'bg-purple-500 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <span className={lastRespectsKOs > 0 ? 'text-purple-300' : 'text-gray-400'}>
                {50 + lastRespectsKOs * 50} BP
              </span>
            </div>
          )}

          {/* Colpi multipli: stessa forma del contatore di Ultimo Rispetto,
              perché è la stessa cosa — uno stato del turno che dichiara chi
              usa l'app, legato alla MOSSA e non all'abilità. */}
          {haColpiMultipli && (
            <div className="flex items-center gap-2 mt-1.5 px-1 py-1 bg-purple-950/30 border border-purple-800/30 rounded text-xs">
              <span className="text-gray-400 shrink-0">{t('editor.colpi')}</span>
              <div className="flex gap-1 flex-wrap">
                {Array.from({ length: colpiMax - colpiMin + 1 }, (_, i) => colpiMin + i).map(n => (
                  <button
                    key={n}
                    type="button"
                    disabled={abilitaMultipla}
                    onClick={() => setColpiScelti(team, index, n)}
                    className={`w-5 h-5 rounded text-[10px] font-bold transition-colors ${
                      colpiScelti === n ? 'bg-purple-500 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                    } ${abilitaMultipla ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              {abilitaMultipla && (
                <span className="text-purple-300">{t('editor.colpi_skill_link')}</span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}