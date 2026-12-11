// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

// La Libreria team in localStorage: la usano l'editor (eager) e la finestra (lazy).
const LS_SAVED_TEAMS = 'sixth_ember_saved_teams'
export const MAX_SAVED_TEAMS = 20

export function loadSavedTeams() {
  try {
    const raw = localStorage.getItem(LS_SAVED_TEAMS)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function persistSavedTeams(teams) {
  try {
    localStorage.setItem(LS_SAVED_TEAMS, JSON.stringify(teams))
  } catch { /* storage pieno */ }
}

/** Aggiunge una squadra: `{ squadre }` se salvata, `{ errore: chiaveI18n }` se no. */
export function salvaSquadra(slots, name) {
  const trimmed = name.trim()
  if (!trimmed) return { errore: 'ui.team_library_name_empty' }
  if (trimmed.length > 40) return { errore: 'ui.team_library_name_too_long' }
  const salvate = loadSavedTeams()
  if (salvate.length >= MAX_SAVED_TEAMS) return { errore: 'ui.team_library_limit' }
  const squadre = [...salvate, { id: Date.now().toString(), name: trimmed, slots, savedAt: new Date().toISOString() }]
  persistSavedTeams(squadre)
  return { squadre }
}
