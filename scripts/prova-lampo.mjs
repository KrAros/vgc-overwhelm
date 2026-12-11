#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * scripts/prova-lampo.mjs      →  npm run prova:lampo   (dopo `npm run build`)
 *
 * «Aprire l'app in italiano da scheda pulita: nessun lampo di inglese»
 * (checklist di L, flusso 13). Con la lingua salvata `it`, un MutationObserver
 * iniettato PRIMA degli script registra ogni testo che entra in pagina. Il
 * criterio: zero testi uguali a una stringa inglese riconoscibile, in
 * qualunque istante (non solo a regime — il lampo dura pochi frame).
 *
 * Righello dichiarato: viewport 1280×900, solo nodi di testo dentro il
 * documento. Restano fuori `aria-label`, `placeholder`, `title`, `<title>`,
 * `<html lang>`, e le modali pigre ancora chiuse.
 * Controllo che si muove: togliendo l'`await caricaLingua` da `main.jsx` la
 * prova vede decine di nodi in inglese (misurato: 73, tre corse su tre).
 * Non è in CI (serve Chrome): si lancia a mano come `layout:gen`.
 */
import puppeteer from 'puppeteer-core'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

/** Valori inglesi che NON compaiono tra i valori italiani e non hanno segnaposto. */
export function soloInglese(en, it) {
  const foglie = (o) => Object.values(o).flatMap((v) => (v && typeof v === 'object' ? foglie(v) : [v]))
  const italiani = new Set(foglie(it))
  return new Set(foglie(en).filter((v) => typeof v === 'string' && v.trim() && !v.includes('{{') && !italiani.has(v)))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const radice = join(fileURLToPath(import.meta.url), '..', '..')
  const leggi = (l) => JSON.parse(readFileSync(join(radice, 'src/locales', `${l}.json`), 'utf8'))
  const inglese = soloInglese(leggi('en'), leggi('it'))
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const porta = await new Promise((ok) => { const s = createServer().listen(0, () => { const { port } = s.address(); s.close(() => ok(port)) }) })
  // Il server lo avvio io e lo fermo io, per pid.
  const server = spawn(join(radice, 'node_modules/.bin/vite'), ['preview', '--port', String(porta), '--strictPort'], { cwd: radice, stdio: 'ignore' })
  let browser
  let esito = 1
  try {
    await wait(2500)
    browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] })
    const p = await browser.newPage()
    await p.setViewport({ width: 1280, height: 900 })
    await p.evaluateOnNewDocument(() => {
      localStorage.setItem('lang', 'it')
      window.__testi = []
      const reg = (n) => {
        const w = document.createTreeWalker(n, 4)
        const dentro = n.nodeType === 3 ? [n] : []
        for (let t = w.nextNode(); t; t = w.nextNode()) dentro.push(t)
        for (const t of dentro) if (t.textContent.trim()) window.__testi.push(t.textContent.trim())
      }
      new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') reg(m.target); for (const n of m.addedNodes) reg(n) } })
        .observe(document, { childList: true, subtree: true, characterData: true })
    })
    await p.goto(`http://localhost:${porta}/vgc-overwhelm/`, { waitUntil: 'networkidle0' })
    const { testi, htmlLang } = await p.evaluate(() => ({ testi: window.__testi, htmlLang: document.documentElement.lang }))
    const lampi = [...new Set(testi.filter((t) => inglese.has(t)))]
    console.log(`testi registrati: ${testi.length} · in inglese: ${lampi.length} · html lang: ${htmlLang}`)
    if (lampi.length) console.log(`esempi: ${lampi.slice(0, 5).join(' | ')}`)
    esito = lampi.length === 0 && htmlLang === 'it' && testi.length > 0 ? 0 : 1
  } catch (e) {
    console.log(`prova interrotta: ${e.message}`)
  } finally {
    await browser?.close(); server.kill()
  }
  process.exit(esito)
}
