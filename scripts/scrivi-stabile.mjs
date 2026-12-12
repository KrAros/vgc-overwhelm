// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const senzaData = (t) => t.replace(/"generatedAt": "[^"]*"/, '')

/** Scrive solo se cambia qualcosa oltre a `generatedAt`: così due corse di fila non fanno diff. */
export function scriviStabile(file, testo) {
  if (existsSync(file) && senzaData(readFileSync(file, 'utf8')) === senzaData(testo)) return
  writeFileSync(file, testo)
}
