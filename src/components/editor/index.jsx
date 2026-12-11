// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useState, useEffect } from 'react'
import useCalcStore from '../../store/useCalcStore'
import { spriteUrl, fallbackSpriteUrl } from '../../utils/sprite'
import { formatPokeName, nomeCompleto } from '../../utils/nomiPokemon'
import PokemonPanel from './SlotEditor.jsx'
import AzioniTeam from './AzioniTeam.jsx'

// ─── TeamEditor (root export) ─────────────────────────────────────────────────

export default function TeamEditor({ team }) {
  const [activeTab, setActiveTab] = useState(0)
  const teamData = useCalcStore(s => s[team])
  const setSlotAttivo = useCalcStore(s => s.setSlotAttivo)
  useEffect(() => { setSlotAttivo(team, activeTab) }, [team, activeTab, setSlotAttivo])
  const editorFocus  = useCalcStore(s => s.editorFocus)
  const tailwind     = useCalcStore(s => s.tailwind)
  const team1Focus   = useCalcStore(s => s.team1Focus)
  const team2Focus   = useCalcStore(s => s.team2Focus)
  const directFocus  = team === 'team1' ? team1Focus : team2Focus

  // Focus da click sprite (editorFocus) — per team specifico
  const [lastFocusTs, setLastFocusTs] = useState(null)
  if (editorFocus && editorFocus.team === team && editorFocus.ts !== lastFocusTs) {
    setLastFocusTs(editorFocus.ts)
    setActiveTab(editorFocus.index)
  }
  // Focus da click cella (directFocus) — useEffect per evitare problemi di ordine
  // Focus da click cella — setTimeout evita cascading renders
  useEffect(() => {
    if (!directFocus) return
    const t = setTimeout(() => setActiveTab(directFocus.index), 0)
    return () => clearTimeout(t)
  }, [directFocus])

  // Card `.ed` del mockup: margine 16 e 12 fra intestazione, schede e corpo, senza fasce bordo a bordo.
  // Sul telefono margine 12: con 16 la riga dei PS sborda di 7 px a 360 (misurato), il corpo non ha spazio da cedere.
  return (
    <div id={`team-editor-${team}`} className="bg-gray-900 rounded-xl border border-line p-4 max-[721px]:p-3 grid grid-cols-1 gap-3 content-start">
      <AzioniTeam team={team} />
      {/* Schede degli slot come `.slot` del mockup: sei colonne uguali che riempiono la riga (tre sul telefono),
          l'attivo in rilievo con la linea più chiara. Almeno 44×44 anche coi nomi corti («Chi»). */}
      <div className="grid grid-cols-6 max-[721px]:grid-cols-3 gap-1">
        {teamData.map((p, i) => {
          const sprite = p?.key ? spriteUrl(p.key) : null
          return (
            <button
              key={i}
              onClick={() => setActiveTab(i)}
              title={p?.key ? nomeCompleto(p.key) : undefined}
              className={`min-h-11 min-w-0 flex flex-col items-center gap-0.5 rounded-lg border px-1 py-2 text-xs ${
                activeTab === i ? 'bg-gray-800 border-line2 text-gray-100' : 'border-line text-gray-300 hover:bg-gray-800/60'
              }`}
            >
              {sprite ? (
                <img
                  src={sprite}
                  alt={p.key}
                  className="size-12 object-contain"
                  onError={e => {
                    const fb = fallbackSpriteUrl(p.key)
                    if (fb && e.target.src !== fb) { e.target.src = fb } else { e.target.style.display = 'none' }
                  }}
                />
              ) : (
                <div className="size-12 rounded-lg bg-gray-800 flex items-center justify-center text-gray-300 text-xs">
                  {i+1}
                </div>
              )}
              <span className="max-w-full truncate text-xs">
                {p?.key ? formatPokeName(p.key) : `P${i+1}`}
              </span>
            </button>
          )
        })}
      </div>
      <PokemonPanel team={team} index={activeTab} tailwindActive={team === 'team1' ? tailwind.t1 : tailwind.t2} />
    </div>
  )
}