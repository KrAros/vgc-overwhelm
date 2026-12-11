// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import RegSelect from './RegSelect.jsx'
import AzioniCondivise from './AzioniCondivise.jsx'
import { caricaLingua } from '../i18n.js'

function LangToggle() {
  const { i18n, t } = useTranslation()
  const lang = i18n.language
  const [open, setOpen] = useState(false)

  /**
   * `it.json` non è più nel bundle: si scarica alla prima richiesta. Da qui
   * in poi `caricaLingua` è idempotente, quindi tornare avanti e indietro fra
   * le due lingue non ripete nessuna richiesta.
   *
   * Il menù si chiude subito, senza aspettare: il file pesa poche decine di
   * kB e tenere aperta la tendina durante il caricamento sembrerebbe un
   * blocco.
   */
  const select = (l) => {
    setOpen(false)
    caricaLingua(l).then(() => {
      // `<html lang>` restava fermo su quello di index.html: screen reader e
      // traduttori automatici leggevano la lingua sbagliata.
      document.documentElement.lang = l
    })
    try {
      localStorage.setItem('lang', l)
    } catch {
      // Storage bloccato: la scelta vale per questa sessione e basta.
    }
  }

  const LANGS = [
    { code: 'en', label: 'English' },
    { code: 'it', label: 'Italiano' },
  ]
  const current = LANGS.find(l => l.code === lang) || LANGS[0]

  return (
    <div className="relative">
      {/* Il nome accessibile deve CONTENERE il testo visibile («EN»), altrimenti
          chi usa il controllo vocale dice «premi EN» e non succede niente: il
          comando cerca «Cambia lingua». È l'audit label-content-name-mismatch,
          peso 0 — non muove il punteggio, ma è l'unico fra i difetti misurati
          che rende un controllo IRRAGGIUNGIBILE invece che solo anonimo. */}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        // 44 px di altezza sul telefono: bersaglio da dito.
        className="ctl min-h-8 justify-center gap-1.5 cursor-pointer max-[721px]:min-h-11"
        aria-expanded={open}
        aria-label={`${t('aria.switch_language')}: ${current.label} (${current.code.toUpperCase()})`}
      >
        {/* Mappamondo + nome + freccia: dice che è la lingua e quale. Niente bandiera
            (decisione di Simone, S4). Sotto i 1181 px resta la sigla, per il posto. */}
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current">
          <circle cx="8" cy="8" r="6.5" />
          <path d="M1.5 8h13M8 1.5c-4 4-4 9 0 13 4-4 4-9 0-13z" />
        </svg>
        <span className="min-[1181px]:hidden">{current.code.toUpperCase()}</span>
        <span className="max-[1181px]:hidden">{current.label}</span>
        <svg aria-hidden="true" viewBox="0 0 10 6" className="w-2.5 fill-none stroke-current text-gray-400">
          <path d="M1 1l4 4 4-4" strokeWidth="1.5" />
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 bg-gray-800 border border-line2 rounded-lg shadow-lg z-50 min-w-27.5 py-1">
          {LANGS.map(l => (
            <button
              key={l.code}
              type="button"
              onClick={() => select(l.code)}
              // t2 e non t3: sul fondo del passaggio (gray-700) t3 scendeva a 3,4:1
              className={`flex items-center w-full px-3 py-1.5 max-[721px]:min-h-11 text-xs hover:bg-gray-700 hover:text-gray-100 transition-colors ${l.code === lang ? 'text-gray-100 font-medium' : 'text-gray-300'}`}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Header() {
  return (
    // 52 px, trasparente, linea sottile sotto: come l'intestazione del mockup A-v2
    // Sotto i 721 px spazi più stretti: a 360 il logo non ci stava.
    <header className="h-13 px-4 flex items-center gap-3 max-[721px]:gap-2 shrink-0 border-b border-line">

      {/* ── SINISTRA: logo «il sei» (stesso disegno di public/favicon.svg) + nome ── */}
      <div className="flex items-center gap-3 min-w-0">
        <span className="flex items-center gap-2 text-sm font-medium whitespace-nowrap">
          <svg aria-hidden="true" viewBox="0 0 32 32" className="size-5 shrink-0 text-brace fill-none stroke-current">
            <circle cx="16" cy="19" r="10" strokeWidth="3.6" />
            <path d="M6 19C6 11 12 4 21 3" strokeWidth="3.6" strokeLinecap="round" />
            <circle cx="16" cy="19" r="4.2" className="fill-current stroke-none" />
          </svg>
          The Sixth Ember
        </span>
        <span className="text-gray-400 text-xs hidden lg:inline whitespace-nowrap">
          Champions Damage Calculator
        </span>
      </div>

      {/* ── nav tab — solo Damage Calc ──
          Era `absolute left-1/2`, centrata sulla FINESTRA: copriva il titolo
          sotto i 414 px e la reg fra 414 e ~716 (misurato). Dal rework S3 sta
          nel flusso subito dopo il logo, come nel mockup A-v2: non può
          sovrapporsi a niente per costruzione, ed è visibile a ogni larghezza.
          Sotto i 721 px le fa posto la reg, che scende sopra gli editor (in App).
          È un'etichetta, non un controllo: grigia come la `.pill` del mockup. */}
      <nav className="flex items-center shrink-0 min-[721px]:ml-2">
        <span className="inline-flex items-center min-h-8 max-[721px]:min-h-11 text-xs px-3 max-[721px]:px-2.5 rounded-lg bg-gray-800 border border-line2 whitespace-nowrap">
          Damage Calc
        </span>
      </nav>

      {/* ── DESTRA: Libreria, Condividi, reg, lingua ── */}
      {/* Spazi di 12 px come il mockup solo da 1181 px: fra 721 e 1180, in italiano,
          con 12 px e la reg a 128 px il nome urtava la pillola (misurato a 721: 28 px mancanti). */}
      <div className="flex items-center gap-2 min-[1181px]:gap-3 shrink-0 ml-auto">
        {/* Libreria e Condividi qui col puntatore; sul telefono sopra gli editor (App). */}
        <AzioniCondivise className="max-[721px]:hidden flex items-center gap-2 min-[1181px]:gap-3" />
        {/* La reg sta con la lingua perché è della stessa specie: una
            preferenza di chi usa l'app, non una condizione della battaglia.
            Le condizioni stanno in TopBar, e cambiano i numeri.
            È larga quanto la reg scelta (field-sizing in RegSelect). Fra 721 e 839 px
            resta max-w-28 per lasciare posto alla pillola: «M-D · in corso (nessun set)»
            senza limite schiacciava il logo fino a 807 px (misurato in S4, it). */}
        <RegSelect className="min-h-8 max-[721px]:hidden max-w-28 min-[840px]:max-w-none" />
        <LangToggle />
      </div>

    </header>
  )
}