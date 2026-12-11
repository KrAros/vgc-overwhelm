#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * scripts/prova-telefono.mjs      →  npm run prova:telefono   (dopo `npm run build`)
 *
 * «La stessa lista su telefono» (checklist di L, flusso 17). Elenco FISSATO
 * per nome (N = 10 passi), a 360 px e a 700 px (fascia intermedia che
 * nessuna misura guardava), con tocco emulato (`isMobile` + `hasTouch`:
 * i clic arrivano come `tap`). Ogni passo ha un controllo che si muove:
 * prima/dopo, mai solo «dopo».
 *
 * Righello dichiarato: Chrome headless, profilo nuovo per ogni larghezza,
 * un passo che non riesce a ESEGUIRE il percorso è «rifare», non «difetto».
 * Non è in CI (serve Chrome): si lancia a mano come `layout:gen`.
 */
import puppeteer from 'puppeteer-core'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { soloInglese } from './prova-lampo.mjs'
import { join } from 'node:path'

const radice = join(fileURLToPath(import.meta.url), '..', '..')
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const LARGHEZZE = [360, 700]
const SQUADRA = `Incineroar @ Sitrus Berry
Ability: Intimidate
Level: 50
Adamant Nature
- Fake Out
- Flare Blitz

Rillaboom @ Assault Vest
Ability: Grassy Surge
Level: 50
Adamant Nature
- Grassy Glide
- Wood Hammer`

const leggi = (l) => JSON.parse(readFileSync(join(radice, 'src/locales', `${l}.json`), 'utf8'))
const INGLESE = soloInglese(leggi('en'), leggi('it'))

const porta = await new Promise((ok) => { const s = createServer().listen(0, () => { const { port } = s.address(); s.close(() => ok(port)) }) })
const server = spawn(join(radice, 'node_modules/.bin/vite'), ['preview', '--port', String(porta), '--strictPort'], { cwd: radice, stdio: 'ignore' })
const URL_APP = `http://localhost:${porta}/vgc-overwhelm/`
const esiti = []

async function percorso(browser, larghezza) {
  const ctx = await browser.createBrowserContext()
  await ctx.overridePermissions(new URL(URL_APP).origin, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write'])
  const p = await ctx.newPage()
  await p.setViewport({ width: larghezza, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
  await p.goto(URL_APP, { waitUntil: 'networkidle0' })

  const testo = () => p.evaluate(() => document.body.innerText)
  const conta = async (t) => (await testo()).split(t).length - 1
  const tap = async (txt, esatto = true) => {
    const h = await p.evaluateHandle((t, e) => [...document.querySelectorAll('button,[role],li,div,span,a')]
      .filter((x) => { const s = (x.getAttribute('aria-label') || x.textContent).trim().toLowerCase(); t = t.toLowerCase(); if (!x.offsetWidth || !x.offsetHeight) return false; return e ? s === t : s.includes(t) }).pop(), txt, esatto)
    const el = h.asElement(); if (!el) throw new Error(`manca «${txt}»`)
    await el.tap(); await wait(350)
  }
  const scrivi = (sel, valore) => p.$eval(sel, (el, v) => {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement
    Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, valore)
  const cerca = async (nome, n = 0) => {
    const campo = (await p.$$('input[placeholder="Search Pokémon..."]'))[n]
    await campo.tap(); await p.keyboard.type(nome, { delay: 15 }); await wait(400)
    await tap(nome, true)
  }
  const etichette = () => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('sixth_ember_custom_sets') || '{}')).flat().map((s) => s.label))

  const passo = async (nome, f) => {
    try { const r = await f(); esiti.push({ larghezza, nome, ok: r === true, nota: r === true ? '' : String(r) }) }
    catch (e) { esiti.push({ larghezza, nome, ok: false, nota: `RIFARE: ${e.message.split('\n')[0]}` }) }
  }

  await passo('1 cerca e scegli un Pokémon', async () => {
    const prima = await conta('Garchomp')
    await cerca('Garchomp')
    return prima === 0 && (await conta('Garchomp')) > 0 || `prima=${prima}`
  })
  await passo('2 import Showdown (Team 2)', async () => {
    const prima = await conta('Rillaboom')
    await tap('Import Team 2'); await wait(300)
    await scrivi('textarea', SQUADRA)
    // Il «Import» del pannello è quello sotto il campo: in barra ce n'è un altro con lo stesso nome.
    const h = await p.evaluateHandle(() => {
      const y = document.querySelector('textarea').getBoundingClientRect().bottom
      return [...document.querySelectorAll('button')].filter((x) => x.textContent.trim() === 'Import' && x.offsetWidth && x.getBoundingClientRect().top > y)[0]
    })
    await h.asElement().tap(); await wait(500)
    return prima === 0 && (await conta('Rillaboom')) > 0 || `prima=${prima}`
  })
  await passo('3 set personalizzato: salva due, cancella il secondo', async () => {
    for (const nome of ['Alfa', 'Beta']) {
      await tap('Custom Sets'); await p.waitForSelector('#nome-set'); await scrivi('#nome-set', nome)
      await tap('Save set'); await tap('Close')
    }
    if ((await etichette()).join() !== 'Alfa,Beta') return `salvati: ${(await etichette()).join()}`
    await tap('Custom Sets'); await tap('Delete Beta'); await tap('Delete set'); await tap('Close')
    return (await etichette()).join() === 'Alfa' || `dopo: ${(await etichette()).join()}`
  })
  await passo('4 libreria: salva il team, ricarica, riapri', async () => {
    await tap('Save Team 1'); await p.waitForSelector('input[placeholder="Rain team"]'); await scrivi('input[placeholder="Rain team"]', 'Prova')
    await tap('Save')
    const salvati = await p.evaluate(() => (localStorage.getItem('sixth_ember_saved_teams') || '').includes('Prova'))
    if (!salvati) return 'non salvato in sixth_ember_saved_teams'
    await p.reload({ waitUntil: 'networkidle0' })
    await tap('Team Library'); await wait(400)
    return (await conta('Prova')) > 0 || 'la libreria, dopo il ricaricamento, non lo elenca'
  })
  await passo('5 nessuno scorrimento di lato', async () => {
    // Contro `larghezza`, NON contro `innerWidth`: in emulazione mobile il viewport si allarga col contenuto
    // (misurato: con body largo 800 px `innerWidth` valeva 800 e la sonda diceva «ok»).
    const sw = await p.evaluate(() => document.documentElement.scrollWidth)
    return sw <= larghezza || `scrollWidth ${sw} > ${larghezza}`
  })
  await passo('6 Inter caricato', async () => {
    const s = await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.family.includes('Inter Variable')).map((f) => f.status) })
    return s.includes('loaded') || `stati: ${s.join()}`
  })
  await passo('9 link condiviso, aperto in un profilo nuovo', async () => {
    await p.goto(URL_APP, { waitUntil: 'networkidle0' }) // chiude la libreria rimasta aperta dal passo 4
    await tap('Share'); await wait(400)
    const link = await p.evaluate(() => navigator.clipboard.readText())
    if (!link.includes('?share=')) return `negli appunti: ${link.slice(0, 40)}`
    const altro = await browser.createBrowserContext()
    try {
      const q = await altro.newPage()
      await q.setViewport({ width: larghezza, height: 800, isMobile: true, hasTouch: true })
      await q.goto(URL_APP, { waitUntil: 'networkidle0' })
      const senza = await q.evaluate(() => document.body.innerText.includes('Rillaboom'))
      await q.goto(link, { waitUntil: 'networkidle0' })
      const con = await q.evaluate(() => /Garchomp/i.test(document.body.innerText) && /Rillaboom/i.test(document.body.innerText))
      return (!senza && con) || `senza link=${senza} con link=${con}`
    } finally { await altro.close() }
  })
  await passo('7 slider SP: l\'ultimo valore dopo il ricaricamento', async () => {
    await p.goto(URL_APP, { waitUntil: 'networkidle0' })
    const SEL = 'input[aria-label="Atk SP — slider"]'
    const prima = await p.$eval(SEL, (el) => el.value)
    await scrivi(SEL, '20')
    await p.reload({ waitUntil: 'networkidle0' })
    const dopo = await p.$eval(SEL, (el) => el.value)
    return (prima !== '20' && dopo === '20') || `prima=${prima} dopo=${dopo}`
  })
  await passo('8 lingua italiana', async () => {
    const prima = await conta('Editor Team 1')
    await tap('Switch language', false); await tap('Italiano', false)
    const dopo = await conta('Editor Team 1')
    return (prima === 0 && dopo > 0) || `«Editor Team 1» prima=${prima} dopo=${dopo}`
  })
  await passo('10 lampo di inglese all\'avvio in italiano', async () => {
    const altro = await browser.createBrowserContext()
    try {
      const q = await altro.newPage()
      await q.setViewport({ width: larghezza, height: 800, isMobile: true, hasTouch: true })
      await q.evaluateOnNewDocument(() => {
        localStorage.setItem('lang', 'it'); window.__testi = []
        new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) {
          const w = document.createTreeWalker(n, 4); const l = n.nodeType === 3 ? [n] : []
          for (let t = w.nextNode(); t; t = w.nextNode()) l.push(t)
          for (const t of l) if (t.textContent.trim()) window.__testi.push(t.textContent.trim()) } }).observe(document, { childList: true, subtree: true })
      })
      await q.goto(URL_APP, { waitUntil: 'networkidle0' })
      const testi = await q.evaluate(() => window.__testi)
      const lampi = testi.filter((t) => INGLESE.has(t))
      return (testi.length > 0 && lampi.length === 0) || `testi=${testi.length} in inglese=${lampi.length}`
    } finally { await altro.close() }
  })
  await ctx.close()
}

let browser
try {
  await wait(2500)
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] })
  for (const w of LARGHEZZE) await percorso(browser, w)
} finally {
  await browser?.close(); server.kill()
}
for (const e of esiti) console.log(`${e.ok ? 'ok  ' : 'ROSSO'} ${e.larghezza} px · ${e.nome}${e.nota ? ' — ' + e.nota : ''}`)
const ko = esiti.filter((e) => !e.ok).length
console.log(`passi: ${esiti.length - ko}/${esiti.length} verdi`)
process.exit(ko ? 1 : 0)
