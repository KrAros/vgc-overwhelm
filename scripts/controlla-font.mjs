#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * scripts/controlla-font.mjs        →  npm run font:check   (dopo `npm run build`)
 *
 * Il CSS di `dist/` dichiara davvero Inter, e i file che cita ci sono?
 * Nasce dall'errore di E: se l'import di `fonts.css` salta la build passa lo
 * stesso e la pagina esce col font di sistema. Il righello è dichiarato:
 * famiglia esatta «Inter Variable», URL citati per intero con la `base` di
 * `vite.config.js` (non il solo nome del file).
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

export const FAMIGLIA = 'Inter Variable'

/** Pura: conta le @font-face della famiglia e raccoglie gli URL woff2 che non esistono. */
export function verificaFont({ css, base, esiste }) {
  void base // l'URL si confronta per intero: la base la applica chi costruisce `esiste`
  const blocchi = css.match(/@font-face\s*\{[^}]*\}/g) ?? []
  const mie = blocchi.filter((b) => new RegExp(`font-family:\\s*["']?${FAMIGLIA}["']?\\s*[;}]`).test(b))
  const urls = mie.flatMap((b) => [...b.matchAll(/url\(\s*["']?([^)"']+\.woff2)["']?\s*\)/g)].map((m) => m[1]))
  return { facce: mie.length, mancanti: urls.filter((u) => !esiste(u)) }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const radice = join(fileURLToPath(import.meta.url), '..', '..')
  const dist = join(radice, 'dist')
  const base = /base:\s*['"]([^'"]+)['"]/.exec(readFileSync(join(radice, 'vite.config.js'), 'utf8'))?.[1]
  if (!base || !existsSync(dist)) {
    console.error('font:check — manca `base` in vite.config.js o `dist/` (lancia prima `npm run build`)')
    process.exit(1)
  }
  const cartella = join(dist, 'assets')
  const css = readdirSync(cartella).filter((f) => f.endsWith('.css'))
    .map((f) => readFileSync(join(cartella, f), 'utf8')).join('\n')
  // Un URL fuori dalla base non esiste, anche se un file con lo stesso nome c'è.
  const esiste = (u) => u.startsWith(base) && existsSync(join(dist, u.slice(base.length)))
  const { facce, mancanti } = verificaFont({ css, base, esiste })
  console.log(`font:check — facce «${FAMIGLIA}»: ${facce} · woff2 mancanti: ${mancanti.length}`)
  if (facce < 1 || mancanti.length) process.exit(1)
}
