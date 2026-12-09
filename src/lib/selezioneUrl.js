// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

// Indirizzo del dettaglio della matrice: `c=riga.colonna.dir[&c2=…][&v=1]` (senza `#`).
// ri = indice squadra 1 (riga), ci = indice squadra 2 (colonna), dir = 't1' | 't2'.

const cella = (s) => `${s.ri}.${s.ci}.${s.dir}`

export function codificaSelezione(first, second, vistaPiena = false) {
  if (!first) return ''
  const p = [`c=${cella(first)}`]
  if (second) p.push(`c2=${cella(second)}`)
  if (vistaPiena) p.push('v=1')
  return p.join('&')
}

// Legge "r.c.dir"; null se malformata o se la cella non esiste (fuori matrice o null).
function leggiCella(testo, matrice) {
  const m = /^(\d+)\.(\d+)\.(t1|t2)$/.exec(testo ?? '')
  if (!m) return null
  const ri = Number(m[1])
  const ci = Number(m[2])
  if (!matrice?.[ri]?.[ci]) return null
  return { ri, ci, dir: m[3] }
}

export function decodificaSelezione(testo, matrice) {
  const p = new URLSearchParams(String(testo ?? '').replace(/^#/, ''))
  const first = leggiCella(p.get('c'), matrice)
  if (!first) return null
  let second = leggiCella(p.get('c2'), matrice)
  // stessa regola di `prossimaSelezione` (lib/selezioneVoce.js): t1 -> difensore = colonna, t2 -> difensore = riga
  const stessoDifensore = second && second.dir === first.dir && (
    first.dir === 't1'
      ? second.ci === first.ci && second.ri !== first.ri
      : second.ri === first.ri && second.ci !== first.ci)
  if (!stessoDifensore) second = null
  return { first, second, vistaPiena: p.get('v') === '1' }
}
