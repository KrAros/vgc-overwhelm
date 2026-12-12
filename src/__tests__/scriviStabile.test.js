import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { it, expect } from 'vitest'
import { scriviStabile } from '../../scripts/scrivi-stabile.mjs'

it('riscrive solo se cambia qualcosa oltre a generatedAt', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'stabile-')), 'x.json')
  const doc = (data, n) => `{"meta": {\n  "generatedAt": "${data}"\n}, "n": ${n}}\n`

  scriviStabile(file, doc('A', 1))
  scriviStabile(file, doc('B', 1))
  expect(readFileSync(file, 'utf8')).toBe(doc('A', 1))

  scriviStabile(file, doc('C', 2))
  expect(readFileSync(file, 'utf8')).toBe(doc('C', 2))
})
