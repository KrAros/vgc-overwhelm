// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * PresetSelect.jsx
 *
 * Dropdown preset meta + set custom, con modal unificato per gestione custom.
 *
 * ARCHITETTURA:
 * - <select> nativo con due gruppi:
 *     1. Meta preset (dall'archivio metaPresets.js)
 *     2. <optgroup "★ Custom"> con i set salvati dall'utente in localStorage
 * - Il valore delle <option> custom usa il prefisso "custom:" + id per
 *   distinguerle dai meta preset nell'onChange.
 * - Modal "Custom set" (aperto dal bottone in SlotEditor):
 *     - Sezione SALVA: anteprima Showdown dello slot corrente + input nome
 *     - Sezione LISTA: ogni set custom con nome e bottone Elimina
 * - I custom set sono tenuti in stato React (useState) e sincronizzati
 *   con localStorage via useMemo su [currentSlug, externalRev].
 *
 * CHIAVE localStorage: 'sixth_ember_custom_sets'
 * STRUTTURA: { [slug]: [ { id, label, nature, item, ability, sps, moves } ] }
 */

import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import useCalcStore from '../../store/useCalcStore'
import { PRESETS_BY_SLUG } from '../../data/metaPresets'
import { scegliCorrispondente } from '../../lib/scegliPreset.js'
import { findMoveKey } from '../../utils/showdownIO.js'
import useReg, { TUTTE } from '../../store/useReg.js'
import { loadCustomSets } from '../../lib/setPersonali.js'
import ScegliChip from './ScegliChip.jsx'
import { IconaSet } from './iconeChip.jsx'

// ── PresetSelect ───────────────────────────────────────────────────────────

export default function PresetSelect({ team, index, currentSlug, currentSlot, externalRev = 0, apertoIniziale = false }) {
  const { t } = useTranslation()
  const setPokemon = useCalcStore(s => s.setPokemon)
  const setNature  = useCalcStore(s => s.setNature)
  const setItem    = useCalcStore(s => s.setItem)
  const setAbility = useCalcStore(s => s.setAbility)
  const setSPs     = useCalcStore(s => s.setSPs)
  const setMove    = useCalcStore(s => s.setMove)

  // selected è derivato dallo slot corrente confrontandolo con i preset
  // disponibili. Questo garantisce che il dropdown rifletta sempre lo stato
  // reale dello store, anche dopo import da nomi o caricamento da URL.
  //
  // PRIORITÀ: meta preset > custom set > '__blank__'
  // Il confronto usa item + ability + nature come firma del set (le mosse
  // possono avere ordine diverso, ma item+ability+nature sono sufficienti
  // per distinguere i preset meta comuni).
  const [manualSelected, setManualSelected] = useState({})



  /**
   * ─── LA CHIAVE DI UN SET META ────────────────────────────────────────────
   *
   * Era l'ETICHETTA, e ci finiva dentro il `value` dell'`<option>`. Reggeva
   * finche' i set venivano da un periodo solo; con due lo stesso Incineroar
   * ha avuto un «Sitrus Support» per parte, e `find` avrebbe preso il primo
   * lasciando il secondo IRRAGGIUNGIBILE — senza errori, senza avvisi,
   * semplicemente non selezionabile.
   *
   * `reg|etichetta` basta perche' la tendina e' gia' filtrata per specie: lo
   * slug e' implicito. `metaPresets.test.js` presidia la chiave completa
   * `slug + reg + etichetta`.
   */
  const chiaveMeta = (p) => `${p.reg}|${p.label}`


  const regScelta = useReg(s => s.reg)

  // Meta preset per questo slug, filtrati per la reg scelta.
  const metaPresets = useMemo(() => {
    const tutti = (currentSlug && PRESETS_BY_SLUG[currentSlug]) || []
    return regScelta === TUTTE ? tutti : tutti.filter(p => p.reg === regScelta)
  }, [currentSlug, regScelta])

  // useMemo rilega customPresets ogni volta che slug o externalRev cambia.
  // externalRev è incrementato da SlotEditor dopo ogni apertura/chiusura del
  // modal custom set, garantendo che il dropdown si aggiorni senza setState
  // dentro un effect.
  const customPresets = useMemo(() => {
    const all = loadCustomSets()
    return (currentSlug && all[currentSlug]) || []
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSlug, externalRev])

  // Deriva il valore selected dal confronto slot corrente vs preset
  const selected = useMemo(() => {
    // 1. Controlla se l'utente ha selezionato manualmente qualcosa
    if (manualSelected[currentSlug] !== undefined) return manualSelected[currentSlug]
    if (!currentSlot || !currentSlug) return '__blank__'
    // 2. Controlla meta preset
    const metaMatch = scegliCorrispondente(metaPresets, currentSlot)
    if (metaMatch) return chiaveMeta(metaMatch)
    // 3. Controlla custom preset
    const customMatch = scegliCorrispondente(customPresets, currentSlot)
    if (customMatch) return `custom:${customMatch.id}`
    return '__blank__'
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSlug, currentSlot?.item, currentSlot?.ability, currentSlot?.nature,
      currentSlot?.sps, currentSlot?.moves,
      metaPresets, customPresets, manualSelected])

  // Quando l'utente sceglie esplicitamente dal select, registriamo la scelta
  // manuale così da non sovrascriverla con la derivazione automatica.
  // Resettiamo il manualSelected quando cambia Pokémon.
  const setSelected = v => setManualSelected(prev => ({ ...prev, [currentSlug]: v }))

    // ── Applica preset ───────────────────────────────────────────────────────

  function applyPreset(preset, isCustom = false) {
    if (!isCustom) {
      // Meta preset: il Pokémon può cambiare (es. forma mega)
      setPokemon(team, index, preset.slug)
      setNature(team, index, preset.nature.toLowerCase())
    } else {
      // Custom preset: il Pokémon rimane lo stesso
      if (preset.nature) setNature(team, index, preset.nature)
    }
    if (preset.item)    setItem(team, index, preset.item)
    if (preset.ability) setAbility(team, index, preset.ability)
    setSPs(team, index, preset.sps || [0,0,0,0,0,0])
    ;(preset.moves || [null,null,null,null]).forEach((m, mi) =>
      setMove(team, index, mi, findMoveKey(m))
    )
  }

  function handleChange(value) {
    setSelected(value)

    if (value === '__blank__') {
      if (currentSlug) setPokemon(team, index, currentSlug)
      setNature(team, index, null)
      setItem(team, index, null)
      setAbility(team, index, null)
      setSPs(team, index, [0,0,0,0,0,0])
      ;[0,1,2,3].forEach(mi => setMove(team, index, mi, null))
      return
    }

    if (value.startsWith('custom:')) {
      // Valore custom: "custom:<id>"
      const id = value.slice(7)
      const preset = customPresets.find(p => p.id === id)
      if (preset) applyPreset(preset, true)
      return
    }

    // Meta preset
    const preset = metaPresets.find(p => chiaveMeta(p) === value)
    if (preset) applyPreset(preset, false)
  }



  const etichettaMeta = (p) => regScelta === TUTTE ? `${p.label} · ${p.reg}` : p.label
  const voci = [
    { chiave: '__blank__', etichetta: t('ui.blank_set') },
    ...metaPresets.map(p => ({ chiave: chiaveMeta(p), etichetta: etichettaMeta(p) })),
    // La reg si mostra solo quando non si sta filtrando su una sola: altrimenti
    // sarebbe la stessa sigla ripetuta su ogni riga.
    ...(customPresets.length > 0
      ? [{ intestazione: '★ Custom' }, ...customPresets.map(p => ({ chiave: `custom:${p.id}`, etichetta: `★ ${p.label}` }))]
      : []),
  ]
  // Il testo del chip viene dal valore scelto, non dall'elenco: se la voce non
  // c'è più (set cancellato) resta «Set vuoto», non la prima voce a caso.
  const scelta = voci.find(v => v.chiave === selected) ?? voci[0]

  return (
    <ScegliChip
      icona={<IconaSet />}
      nome={t('aria.preset')}
      larghezza={320}
      valore={scelta.etichetta}
      opzioni={voci}
      selezionato={selected}
      onScegli={handleChange}
      apertoIniziale={apertoIniziale}
    />
  )
}
