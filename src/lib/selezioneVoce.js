// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

// La selezione della matrice, in funzioni pure: le usa DamageTable sia al click
// sia nel ripristino da `#c=…`. Il modulo NON importa lo store: il ripristino da
// indirizzo non può quindi cambiare il meteo (lo fa solo handleSelect al click).

import { codificaSelezione, decodificaSelezione } from './selezioneUrl.js'

/** L'entry di una cella: ri = riga (squadra 1), ci = colonna (squadra 2), dir = 't1' | 't2'. */
export function creaVoce(ri, ci, dir, team1, team2, matrice) {
  const t1 = dir === 't1'
  const cella = matrice?.[ri]?.[ci]
  // `field` non entra nell'entry: il ReportPanel lo ricostruisce dallo store a
  // ogni render, così cambiare meteo col pannello aperto lo aggiorna.
  return {
    ri, ci, dir,
    atk: t1 ? team1[ri] : team2[ci],
    def: t1 ? team2[ci] : team1[ri],
    allMoves: t1 ? cella?.mosseT1 : cella?.mosseT2,
    atkTeam: t1 ? 'team1' : 'team2',
    atkIndex: t1 ? ri : ci,
    defTeam: t1 ? 'team2' : 'team1',
    defIndex: t1 ? ci : ri,
  }
}

const stessa = (a, b) => a && a.ri === b.ri && a.ci === b.ci && a.dir === b.dir

/** La selezione dopo il click su `voce`: { first, second }. */
export function prossimaSelezione({ first, second }, voce) {
  if (stessa(first, voce)) return { first: null, second: null }
  if (stessa(second, voce)) return { first, second: null }
  if (!first) return { first: voce, second: null }
  // t1: il difensore è la colonna; t2: è la riga.
  const sameDefender = first.dir === voce.dir && (
    voce.dir === 't1' ? (first.ci === voce.ci && first.ri !== voce.ri)
                      : (first.ri === voce.ri && first.ci !== voce.ci)
  )
  if (sameDefender) return { first, second: voce }
  return { first: voce, second: null }
}

/** Vero se uno slot scelto è stato svuotato: il dettaglio non ha più di chi parlare. */
export function selezioneOrfana(selezione, team1, team2) {
  const pieno = (squadra, i) => !!(squadra === 'team1' ? team1 : team2)[i]?.key
  return !!selezione?.some(v => !pieno(v.atkTeam, v.atkIndex) || !pieno(v.defTeam, v.defIndex))
}

/** La selezione letta da `#c=…`, o null se l'indirizzo non indica una cella piena.
 *  `vistaPiena` (`v=1`) si legge qui, prima che `scriviIndirizzo` lo tolga. */
export function selezioneDaIndirizzo(hash, team1, team2, matrice) {
  const d = decodificaSelezione(hash, matrice)
  if (!d) return null
  const voce = (s) => s && creaVoce(s.ri, s.ci, s.dir, team1, team2, matrice)
  return { first: voce(d.first), second: voce(d.second), vistaPiena: d.vistaPiena }
}

/** Scrive la selezione nell'indirizzo con replaceState: la cronologia non cresce. */
export function scriviIndirizzo({ first, second }, win) {
  const h = codificaSelezione(first, second)
  const { pathname, search } = win.location
  // Il marcatore della vista piena (lib/dettaglio.js) vale solo sulla voce con v=1: qui non si copia.
  const stato = { ...win.history.state }
  delete stato.vistaPiena
  win.history.replaceState(Object.keys(stato).length ? stato : null, '', pathname + search + (h ? `#${h}` : ''))
}
