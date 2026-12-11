#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * scripts/prova-cancella-set.mjs      →  npm run prova:cancella-set   (dopo `npm run build`)
 *
 * Il passo «cancella il set» dei flussi a mano (L, flusso 18), percorso con
 * Chrome: vitest qui non ha un DOM, e il rendering statico non clicca.
 * Si salvano DUE set e si cancella il SECONDO: «n → n-1» da solo passerebbe
 * anche cancellando quello sbagliato. Si legge `localStorage`, non lo schermo.
 * Non è in CI (serve Chrome): si lancia a mano come `layout:gen`.
 *
 * Controllo che si muove: con `elimina()` reso no-op la prova diventa rossa.
 */
import puppeteer from 'puppeteer-core'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const radice = join(fileURLToPath(import.meta.url), '..', '..')
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const porta = await new Promise((ok) => { const s = createServer().listen(0, () => { const { port } = s.address(); s.close(() => ok(port)) }) })
// Il server lo avvio io e lo fermo io, per pid: niente `npx`, che lascia il figlio vivo.
const server = spawn(join(radice, 'node_modules/.bin/vite'), ['preview', '--port', String(porta), '--strictPort'], { cwd: radice, stdio: 'ignore' })
let browser
const fallimenti = []
const controlla = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'ROSSO'} ${msg}`); if (!ok) fallimenti.push(msg) }

try {
  await wait(2500)
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] })
  const p = await browser.newPage()
  await p.setViewport({ width: 1280, height: 900 })
  await p.goto(`http://localhost:${porta}/vgc-overwhelm/`, { waitUntil: 'networkidle0' })

  const etichette = () => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('sixth_ember_custom_sets') || '{}')).flat().map((s) => s.label))
  // L'ultimo che combacia: il «Cancel» della conferma sta dopo quello della finestra.
  const clic = async (txt, esatto = true) => {
    const h = await p.evaluateHandle((t, e) => [...document.querySelectorAll('button,[role=option],li')]
      .filter((x) => { const s = (x.getAttribute('aria-label') || x.textContent).trim(); return e ? s === t : s.includes(t) }).pop(), txt, esatto)
    await h.asElement().click(); await wait(300)
  }
  const salva = async (nome) => { await clic('Custom Sets'); await p.waitForSelector('#nome-set'); await p.type('#nome-set', nome); await clic('Save set'); await clic('Close') }

  const ricerca = (await p.$$('input[placeholder="Search Pokémon..."]'))[0]
  await ricerca.click(); await p.keyboard.type('Garchomp', { delay: 20 }); await wait(400)
  await p.mouse.click(60, 660); await wait(600) // primo suggerimento: Garchomp
  await salva('Alfa'); await salva('Beta')
  controlla((await etichette()).join() === 'Alfa,Beta', 'salvati due set: Alfa, Beta')

  await clic('Custom Sets'); await clic('Delete Beta')
  controlla((await etichette()).length === 2, 'con la conferma aperta non è ancora cancellato niente')
  await clic('Cancel')
  controlla((await etichette()).length === 2, 'Annulla lascia due set')
  await clic('Delete Beta'); await clic('Delete set')
  controlla((await etichette()).join() === 'Alfa', 'Conferma cancella Beta e lascia Alfa (non l\'altro)')
} catch (e) {
  fallimenti.push(`prova interrotta: ${e.message}`); console.log(`ROSSO prova interrotta: ${e.message}`)
} finally {
  await browser?.close(); server.kill()
}
process.exit(fallimenti.length ? 1 : 0)
