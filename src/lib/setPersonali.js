// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

// Letti sia dal menù dei set (eager) sia dalla modale (lazy): stanno qui per non far dipendere l'una dall'altra.
// ── Costante localStorage ──────────────────────────────────────────────────
const LS_CUSTOM_SETS = 'sixth_ember_custom_sets'

// ── Helpers localStorage ───────────────────────────────────────────────────

export function loadCustomSets() {
  try {
    const raw = localStorage.getItem(LS_CUSTOM_SETS)
    return raw ? JSON.parse(raw) : {}
  } catch { return {} }
}

export function saveCustomSets(all) {
  try {
    localStorage.setItem(LS_CUSTOM_SETS, JSON.stringify(all))
  } catch { /* storage pieno */ }
}
