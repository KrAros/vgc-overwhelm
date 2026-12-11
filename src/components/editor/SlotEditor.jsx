// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useState, lazy, Suspense } from 'react'
import { STAT_NAMES } from '../../utils/statCalc'
import pokemonData from '../../data/pokemon.json'
import movesData   from '../../data/moves.json'
import useCalcStore from '../../store/useCalcStore'
import { NATURES, NATURE_MODIFIERS } from '../../data/natures.js'
import { TYPE_NAMES, TYPE_COLORS } from '../../data/typeChart.js'
import { spriteUrl, fallbackSpriteUrl } from '../../utils/sprite'
import { normalizeAbilityKey, ABILITY_EFFECTS } from '../../data/abilityEffects.js'
import { MAX_SP_TOTAL, MAX_SP_PER_STAT } from '../../lib/rules.js'




import PresetSelect from './PresetSelect.jsx'
import IconaAzione from './IconaAzione.jsx'
import { cambioForma } from '../../lib/formaMega.js'
import ConfermaModale from '../ConfermaModale.jsx'
import { ICONE, AZIONE_CON_TESTO } from './barraAzioni.js'
import StatRow, { COL_NOME, COL_BASE, COL_NAT, COL_SP, COL_TOT, COL_BOOST, COL_MOD, GRIGLIA_TELEFONO } from './StatRow.jsx'
import StatusSelect from './StatusSelect.jsx'
import BarraPS from './BarraPS.jsx'
import { nomeCompleto } from '../../utils/nomiPokemon.js'
import BadgeTipo from './BadgeTipo.jsx'
import { PokemonSearch, MoveSearch, ItemSearch, AbilitySelect } from './SearchSelects.jsx'
import ScegliChip from './ScegliChip.jsx'
import { IconaNatura } from './iconeChip.jsx'
import { useTranslation } from 'react-i18next'
import AbilityFlags from './AbilityFlags.jsx'
import { psMassimi, psCorrenti } from '../../lib/psSlot.js'
import { teamToShowdown } from '../../utils/showdownIO.js'
// Si aprono solo con un clic: fuori dal primo scaricamento (soglia del bundle).
const ImportModal = lazy(() => import('./Modals.jsx').then(m => ({ default: m.ImportModal })))
const CustomSetModal = lazy(() => import('./CustomSetModal.jsx').then(m => ({ default: m.CustomSetModal })))
const DuplicateModal = lazy(() => import('./Modals.jsx').then(m => ({ default: m.DuplicateModal })))

// ─── PokemonPanel ─────────────────────────────────────────────────────────────

const SIMBOLO_MEGA = 'M12.3 1.7C10.4 3.7 1.9 5.3 2 10.7C2.2 15.4 7.6 16 11.1 16.7C13.3 17.3 13.3 20.4 11.7 22.3C13.6 20.3 22.1 18.7 22 13.3C21.8 8.6 16.4 8 12.9 7.3C10.7 6.7 10.7 3.6 12.3 1.7ZM6 10.7L16.1 8.5M7.9 15.5L18 13.3'

export default function PokemonPanel({ team, index, tailwindActive = false }) {
  const { t } = useTranslation()
  const STAT_LABELS = ['', 'Atk', 'Def', 'SpA', 'SpD', 'Spe']
  const nomeNatura = (n) => t(`natures.${n}`, { defaultValue: n.charAt(0).toUpperCase() + n.slice(1) })
  const modNatura = (n) => { const m = NATURE_MODIFIERS[n]; return m && m[0] !== 0 ? m : null }
  const etichettaNatura = (n) => { const m = modNatura(n); return m ? `${nomeNatura(n)} (+${STAT_LABELS[m[0]]}, -${STAT_LABELS[m[1]]})` : nomeNatura(n) }
  // Versione colorata (rosso sale, blu scende) per la parte visibile; il nome accessibile resta quello testuale.
  const effettoNatura = (n) => {
    const m = modNatura(n)
    return m ? <><span className="text-red-400">+{STAT_LABELS[m[0]]}</span> <span className="text-blue-400">−{STAT_LABELS[m[1]]}</span></> : t('ui.nature_neutral_short')
  }
  const nodoNatura = (n) => {
    const m = modNatura(n)
    return m ? (
      <>
        <span className="min-w-0 truncate">{nomeNatura(n)}</span>
        <span className="shrink-0 text-red-400">+{STAT_LABELS[m[0]]}</span>
        <span className="shrink-0 text-blue-400">−{STAT_LABELS[m[1]]}</span>
      </>
    ) : nomeNatura(n)
  }
  const pokemon        = useCalcStore(s => s[team][index])
  const level          = useCalcStore(s => s.level)
  const setPokemon     = useCalcStore(s => s.setPokemon)
  const cambiaForma    = useCalcStore(s => s.cambiaForma)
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
  const mostraAvviso = useCalcStore(s => s.mostraAvviso)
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
  // Solo il Pokémon avversario in campo (lo slot aperto nell'altro editor): cambiando slot l'effetto passa.
  const avv = opponentTeam[useCalcStore(s => s.slotAttivo[team === 'team1' ? 'team2' : 'team1'])]
  const opponentHasIntimidateActive = avv?.ability?.toLowerCase() === 'intimidate' && !!avv.abilityFlags?.intimidateActive
  const effAbilita = ABILITY_EFFECTS[normalizeAbilityKey(ability)]
  const abilitaAttivata = opponentHasIntimidateActive && !!(effAbilita?.defiant || effAbilita?.competitive || effAbilita?.rattled || effAbilita?.intimidateInverte)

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
    navigator.clipboard.writeText(paste).then(() => mostraAvviso(t('editor.pokemon_copied', { name: nomeCompleto(pokemon.key) })))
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

  const sprite = data && (
    <img
      src={spriteUrl(pokemon.key)}
      alt={pokemon.key}
      className="w-16 h-16 object-contain"
      onError={e => {
        const fb = fallbackSpriteUrl(pokemon.key)
        if (fb && e.target.src !== fb) { e.target.src = fb } else { e.target.style.display = 'none' }
      }}
    />
  )

  return (
    // Il margine lo dà la card dell'editor (p-4, come `.ed` del mockup).
    <div>
      {/* Barra azioni: icona e nome quando c'è posto (PC), solo icone 44x44 sul
          telefono, col nome nel bollo al passaggio e al focus. Importa ed Esporta
          nello stesso ordine dell'intestazione del team. Conta la larghezza
          dell'editor, non della finestra.
          Duplica/Esporta/Elimina restano disabilitati se lo slot è vuoto. */}
      <div role="toolbar" aria-label={t('editor.actions')} className="@container mb-1 flex items-center justify-end gap-1 text-xs">
        {[
          // Set personali: visibile solo se c'è un Pokémon nello slot. Icona della finestra che apre.
          data && { k: 'set', nome: t('editor.manage_custom_sets'), breve: t('editor.manage_custom_sets'), onClick: () => setShowCustomModal(true), colore: 'text-amber-300', d: ICONE.appunti },
          { k: 'dup', nome: t('editor.duplicate_pokemon'), breve: t('editor.duplicate'), onClick: handleDuplicate, vuoto: !data, colore: showDuplicate ? 'bg-brace/15 text-brace' : 'text-gray-400', d: 'M9 9h9a2 2 0 012 2v7a2 2 0 01-2 2h-7a2 2 0 01-2-2V9zM5 15V6a2 2 0 012-2h9' },
          { k: 'imp', nome: t('editor.import_showdown'), breve: t('ui.import'), onClick: handleImport, colore: showImport ? 'bg-brace/15 text-brace' : 'text-gray-400', d: ICONE.importa },
          { k: 'exp', nome: t('editor.export_showdown'), breve: t('ui.export'), onClick: handleExport, vuoto: !data, colore: 'text-gray-400', d: ICONE.esporta },
        ].filter(Boolean).map(b => (
          // Il tooltip sta FUORI dal bottone: dentro, il suo testo allargava lo
          // scrollWidth del bottone e la misura di layout lo contava come sbordo.
          <span key={b.k} className="group relative">
            <button
              type="button"
              aria-label={b.nome}
              onClick={b.vuoto ? undefined : b.onClick}
              disabled={b.vuoto}
              className={`peer flex h-11 min-w-11 items-center justify-center gap-2 rounded-lg transition @min-[35rem]:px-3 hover:bg-gray-700 hover:text-gray-100 focus-visible:outline-2 focus-visible:outline-gray-100 disabled:cursor-not-allowed disabled:text-gray-600 disabled:hover:bg-transparent ${b.colore}`}
            >
              <IconaAzione d={b.d} />
              <span className="hidden @min-[35rem]:inline">{b.breve}</span>
            </button>
            <span role="tooltip" className="pointer-events-none absolute bottom-[calc(100%+4px)] left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-md border border-gray-600 bg-gray-950 px-2 py-1 text-xs text-gray-100 hidden group-hover:block peer-focus-visible:block @min-[35rem]:hidden!">{b.nome}</span>
          </span>
        ))}
        <span className="mx-2 h-[22px] w-px bg-gray-700" aria-hidden="true" />
        <button
          type="button"
          aria-label={t('editor.delete_pokemon')}
          onClick={data ? () => setConfermaElimina(true) : undefined}
          disabled={!data}
          className={`${AZIONE_CON_TESTO} text-red-400 hover:bg-red-950/50 hover:text-red-300 disabled:cursor-not-allowed disabled:text-gray-600 disabled:hover:bg-transparent`}
        >
          <IconaAzione d={ICONE.cestino} />
          <span>{t('ui.delete')}</span>
        </button>
      </div>

      {confermaElimina && data && (
        <ConfermaModale
          titolo={t('editor.delete_ask', { name: nomeCompleto(pokemon.key) })}
          testo={t('editor.delete_body')}
          azione={t('editor.delete_named', { name: nomeCompleto(pokemon.key) })}
          onAnnulla={() => setConfermaElimina(false)}
          onConferma={() => { setConfermaElimina(false); setPokemon(team, index, ''); setAbility(team, index, '') }}
        />
      )}

      {/* Pannelli inline: Importa / Duplica */}
      {showImport && (
        <Suspense fallback={null}><ImportModal team={team} index={index} onClose={() => setShowImport(false)} /></Suspense>
      )}
      {showDuplicate && data && (
        <Suspense fallback={null}><DuplicateModal team={team} sourceIndex={index} onClose={() => setShowDuplicate(false)} /></Suspense>
      )}
      {showCustomModal && data && pokemon?.key && (
        <Suspense fallback={null}>
          <CustomSetModal
            slug={pokemon.key}
            currentSlot={pokemon}
            onClose={() => setShowCustomModal(false)}
            onChanged={() => setCustomRev(r => r + 1)}
          />
        </Suspense>
      )}

      {/* Sul telefono ricerca e set prendono tutta la larghezza (mockup): sprite e tipi vanno sotto. */}
      <div className="flex gap-3 mb-3 max-[721px]:grid max-[721px]:grid-cols-[auto_minmax(0,1fr)] max-[721px]:gap-y-1.5">
        {data && (
          <div className="flex shrink-0 flex-col items-center gap-2 max-[721px]:col-start-1 max-[721px]:row-start-2 max-[721px]:row-span-3">
            {/* Con una Mega possibile lo sprite fa da interruttore: il simbolo sta in
                basso a destra, come lo strumento nella tabella danni; da Mega il cerchio è arcobaleno. */}
            {cambioForma(pokemon) ? (
              <button
                type="button"
                aria-label={t('editor.mega_form')}
                title={t('editor.mega_form')}
                aria-pressed={pokemon.key.includes('-mega')}
                onClick={() => cambiaForma(team, index)}
                className="group/mega relative size-16 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-100"
              >
                {sprite}
                <span aria-hidden="true" className="absolute bottom-0 right-0 size-5.5 rounded-full bg-gray-600 p-0.5 transition group-hover/mega:brightness-150 group-aria-pressed/mega:bg-[conic-gradient(#f87171,#facc15,#4ade80,#38bdf8,#a78bfa,#f472b6,#f87171)]">
                  <span className="flex size-full items-center justify-center rounded-full bg-gray-900 text-gray-500 group-aria-pressed/mega:text-brace">
                    <span className="flex scale-90"><IconaAzione d={SIMBOLO_MEGA} /></span>
                  </span>
                </span>
              </button>
            ) : sprite}
            {/* Badge tutti della stessa misura (88 px: «COLEOTTERO» è il nome
                più lungo), sotto lo sprite e non accanto alla ricerca. */}
            {data?.type?.map(typeId => {
              const typeName = TYPE_NAMES[typeId]
              return (
                <BadgeTipo key={typeId} nome={t(`types.${typeName}`, { defaultValue: typeName })} colore={TYPE_COLORS[typeName] || 'bg-gray-600 text-white'} extra="shadow-sm" />
              )
            })}
          </div>
        )}
        <div className="flex-1 min-w-0 flex flex-col gap-1.5 max-[721px]:contents">
          {/* `flex-wrap` solo sotto `sm`: la tendina del set va a capo, i badge
              dei tipi restano accanto alla ricerca. `order-last` serve a questo
              — senza, sarebbero i badge a finire sulla terza riga.

              A 360 px questa riga stringeva il set a 3-23 px di testo, cioè
              «Set v» delle foto. La ricerca prende un terzo e i badge dei tipi
              non si comprimono: quello che restava era tutto per la tendina. */}
          <div className="flex flex-col gap-2 max-[721px]:col-span-2 max-[721px]:row-start-1 min-[721px]:max-[1023px]:flex-row min-[1280px]:flex-row">
            {/* Su telefono metà riga invece di un terzo: a 360 px un terzo vale
                78 px e «flutter-mane» ne chiede 98 — è il «Charizard·» delle
                foto. Lo spazio c'è perché in P-2/5 la tendina del set è andata
                a capo, lasciando la prima riga alla ricerca e ai badge. */}
            <div className="min-w-0 min-[721px]:max-[1023px]:flex-[1.2] min-[1280px]:flex-[1.2]">
              <PokemonSearch value={pokemon?.key} onChange={handlePokemonChange} />
            </div>
            {pokemon?.key && (
              <>
                <div className="min-w-0 min-[721px]:max-[1023px]:flex-1 min-[1280px]:flex-1">
                  <PresetSelect team={team} index={index} currentSlug={pokemon?.key} currentSlot={pokemon} externalRev={customRev} />
                </div>
              </>
            )}
          </div>
          {/* Come nel mockup approvato: nome+set, poi PS, poi abilita'/natura/strumento. */}
          {data && (
            /* Lo stato: riga sua, mezza larghezza. Il perche' di tutt'e due le
               scelte sta in `StatusSelect.jsx`, con le misure. */
            /* Niente `mt-2`: il contenitore e' gia' `flex flex-col gap-1.5`, e
               una spaziatura in piu' rendeva questa riga piu' staccata di
               tutte le altre. Lo spazio dalla riga di abilita'/natura/strumento
               e' adesso lo stesso che c'e' fra quella e la ricerca sopra. */
            /* Telefono: altezza libera e controlli in alto, perche' la barra PS va a capo (BarraPS.jsx). */
            <div data-ancora className="flex items-center gap-2 w-full min-[721px]:h-9 max-[720px]:items-start">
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
            <div data-ancora className="flex flex-col gap-2 w-full min-[700px]:max-[1023px]:flex-row min-[1280px]:flex-row">
              <div className="min-w-0 min-[700px]:max-[1023px]:flex-auto min-[1280px]:flex-auto">
                <AbilitySelect specie={nomeCompleto(pokemon.key)} value={ability} abilities={data?.abilities} onChange={a => setAbility(team, index, a)} flags={abilityFlags} onFlagChange={(flag, val) => setAbilityFlag(team, index, flag, val)} attivata={abilitaAttivata} />
              </div>
              <div className="min-w-0 min-[700px]:max-[1023px]:flex-auto min-[1280px]:flex-auto min-[700px]:max-[1023px]:shrink-0 min-[1280px]:shrink-0">
                <ScegliChip
                  icona={<IconaNatura />}
                  nome={t('aria.nature')}
                  valore={nature ? etichettaNatura(nature) : t('ui.nature_neutral')}
                  valoreNodo={nature ? nodoNatura(nature) : null}
                  opzioni={[{ chiave: '', etichetta: t('ui.nature_neutral') }, ...NATURES.map(n => ({ chiave: n, etichetta: nomeNatura(n), effetto: effettoNatura(n) }))]}
                  selezionato={nature || ''}
                  onScegli={n => setNature(team, index, n || null)}
                />
              </div>
              <div className="min-w-0 min-[700px]:max-[1023px]:flex-auto min-[1280px]:flex-auto">
                <ItemSearch value={item} onChange={m => setItem(team, index, m)} />
              </div>
            </div>
          )}
          {data && ability && (
            <AbilityFlags
              ability={ability}
              flags={abilityFlags}
              onFlagChange={(flag, val) => setAbilityFlag(team, index, flag, val)}
            />
          )}
        </div>
      </div>

      {data && (
        <>
          <div className="border-t border-gray-700/50 pt-2">
            <div className={`flex items-center gap-1 min-[721px]:gap-2.5 min-h-6 text-xs [&>*]:shrink-0 text-gray-400 max-[721px]:text-center ${GRIGLIA_TELEFONO}`}>
              <span className={COL_NOME}>{t("report.stat")}</span>
              <span className={`max-[721px]:hidden ${COL_BASE} text-right`}>{t("report.base")}</span>
              {/* Gli SP USATI, non i rimasti: «57/66» si legge al naturale.
                  Giallo quando non sono 66 (anche la micro-barra sotto, in
                  proporzione agli SP spesi), con il triangolo; verde a 66. */}
              <span className="flex flex-1 min-w-0 flex-col items-center gap-0.5">
                <span className={`font-medium tabular-nums whitespace-nowrap ${total === MAX_SP_TOTAL ? 'text-green-400' : 'text-amber-300'}`}>
                  {total !== MAX_SP_TOTAL && <span aria-hidden="true" className="max-[721px]:hidden">⚠ </span>}
                  <span className="max-[721px]:hidden">SP </span>{total}/{MAX_SP_TOTAL}
                </span>
                <span className="max-[721px]:hidden h-1 w-full max-w-[120px]" style={{ background: `linear-gradient(to right,${total === MAX_SP_TOTAL ? '#4ade80' : '#fcd34d'} ${total / MAX_SP_TOTAL * 100}%,var(--color-gray-700) 0)` }} />
              </span>
              <span className={`max-[721px]:hidden ${COL_NAT}`} />
              <span className={`max-[721px]:w-auto ${COL_SP}`}><span className="min-[721px]:hidden">SP</span></span>
              <span className={`${COL_TOT} text-right max-[721px]:text-center`}>{t("report.tot")}</span>
              <span className={`${COL_BOOST} text-center`}>{t("report.boost")}</span>
              <span className={`max-[721px]:hidden ${COL_MOD} text-center`}>{t("report.mod")}</span>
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
          <div data-ancora className="grid grid-cols-1 min-[700px]:max-[1023px]:grid-cols-2 min-[1280px]:grid-cols-2 gap-2 mt-3 border-t border-gray-700/50 pt-3">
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
              {/* Scelta su viola-600 (qui e nei colpi): il bianco sul 500 stava a 4,1:1. */}
              <div className="flex gap-1">
                {[0,1,2,3].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setLastRespectsKOs(team, index, n)}
                    className={`w-5 h-5 rounded text-xs font-medium transition-colors ${
                      lastRespectsKOs === n ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-gray-100'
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
                    className={`w-5 h-5 rounded text-xs font-medium transition-colors ${
                      colpiScelti === n ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-gray-100'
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