// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

/**
 * src/components/RegSelect.jsx
 *
 * La reg da cui pescare i set proposti.
 *
 * ─── PERCHE' STA NELL'INTESTAZIONE E NON NELLA STRISCIA DELLE OPZIONI ──────
 *
 * Perché non è una condizione di battaglia. Distortozona, meteo, terreno e
 * nemici in campo cambiano il numero, e stanno insieme per quello. La reg
 * cambia soltanto **cosa ti viene proposto mentre scrivi la squadra**: è una
 * preferenza, e la sua compagnia naturale è la lingua.
 *
 * C'è anche una ragione misurata: `TopBar.jsx` avverte che la sua striscia è
 * al limite del contenuto e che sotto `xl` va già a capo. Aggiungerci un
 * selettore avrebbe spinto quella misura senza che nessuno se ne accorgesse
 * fino al prossimo controllo del layout.
 *
 * ─── QUI C'ERANO LE STAGIONI ───────────────────────────────────────────────
 *
 * La tendina elencava M-1…M-5 raggruppate per reg. Sembrava più informativa, e
 * nascondeva set: scegliendo M-5 se ne vedevano 2 su 22, perché gli altri
 * erano etichettati M-4 pur essendo perfettamente giocabili. Le specie
 * cambiano solo fra reg, quindi è la reg a decidere cosa si può usare.
 *
 * Le stagioni non sono sparite dai dati: `reg.js` le usa ancora per sapere
 * quale reg è in corso oggi. Semplicemente non si scelgono più.
 *
 * `<select>` nativo, come `PresetSelect`: su mobile apre il selettore di
 * sistema, che è più accessibile di qualunque tendina disegnata a mano.
 */

import { useTranslation } from 'react-i18next'
import { REG, regCorrente } from '../lib/reg.js'
import useReg, { TUTTE, REG_CON_SET } from '../store/useReg.js'

export default function RegSelect({ className = '' }) {
  const { t } = useTranslation()
  const reg = useReg(s => s.reg)
  const setReg = useReg(s => s.setReg)
  const corrente = regCorrente()

  return (
    <select
      value={reg}
      onChange={(e) => setReg(e.target.value)}
      aria-label={t('ui.reg_filter')}
      title={t('ui.reg_filter')}
      /* ─── LA LARGHEZZA LA DECIDE CHI LO MONTA ────────────────────────────
         Un <select> nativo si dimensiona sull'opzione PIU' LUNGA, non su
         quella scelta. Fino a S3 qui c'era `w-18` sotto i 480 px, perché
         nell'intestazione da 360 px schiacciava il marchio. Dal rework S3
         sotto i 721 px la reg sta sopra gli editor, dove c'è posto, e
         l'intestazione la restringe da sé: larghezza e visibilità arrivano
         da `className`. Il testo che avanza si vede aprendo la tendina.
         Aspetto: `ctl` come gli altri controlli dell'intestazione (S4); resta
         un <select> vero, l'altezza la passa chi lo monta.
         `field-sizing-content` (S4): largo quanto la reg scelta, non quanto
         l'opzione più lunga, come il «M-B ▾» del mockup. Dove il browser non
         lo conosce (Firefox) resta largo come prima. */
      className={`${className} ctl ctl-freccia field-sizing-content cursor-pointer`}
    >
      <option value={TUTTE}>{t('ui.reg_all')}</option>
      {/* ─── DALLA PIU' RECENTE ALLA PIU' VECCHIA ───────────────────────────
          Il registro elenca in ordine cronologico, M-A prima di M-B, perche'
          e' l'ordine in cui le cose sono successe. Qui serve l'opposto: chi
          apre la tendina cerca quasi sempre la reg in corso, che e' l'ultima
          ed e' anche quella scelta di default.

          `[...REG]` perche' `reverse()` muta l'array, e REG e' il modulo. */}
      {[...REG].reverse().map(r => (
        <option key={r.id} value={r.id}>
          {/* La reg in corso si marca. Senza, l'utente non ha modo di sapere
              quale sia: gli identificatori non lo dicono, e la data di oggi
              non è scritta da nessuna parte nell'interfaccia. */}
          {r.id === corrente ? t('ui.reg_current', { id: r.id }) : r.id}
          {REG_CON_SET.has(r.id) ? '' : ` ${t('ui.reg_no_sets')}`}
        </option>
      ))}
    </select>
  )
}
