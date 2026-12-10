// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { GRUPPI_MODIFICATORI, NOME_MODIFICATORE, attiviDelLato } from '../lib/modificatori'

/**
 * Il riquadro dei modificatori di UNA squadra: intestazione con gli attivi,
 * chip raggruppati per lato e allineati in colonne, una riga che descrive il
 * chip sotto il puntatore o il focus.
 *
 * Riceve i valori e il setter da ControlBar, invece di leggerli dallo store,
 * perché in SSR zustand serve solo lo stato iniziale: così il test può
 * renderlo con qualunque combinazione accesa.
 *
 * Le azioni della squadra (Importa/Esporta/Cancella) stanno nell'editor del team (S3, Task 6).
 */
export default function ModificatoriTeam({ lato, nome, valori, onToggle }) {
  const { t } = useTranslation()
  const id = useId()
  const [descritto, setDescritto] = useState(null)
  const attivi = attiviDelLato(valori, lato)
  const nomeDi = (k) => t(NOME_MODIFICATORE[k])

  const chip = (k) => {
    const acceso = !!valori[k]?.[lato]
    return (
      <button key={k} type="button" data-mod={k} aria-pressed={acceso}
        onClick={() => { onToggle(k); setDescritto(k) }}
        onMouseEnter={() => setDescritto(k)} onFocus={() => setDescritto(k)}
        /* `chip` condiviso. Qui senza pallino, come `.chip[aria-pressed=true]` del mockup:
           l'attivo lo dicono sfondo e bordo, e il riepilogo della squadra lo scrive per nome.
           Sul telefono 44 px e 14 px di lato, come `.tools .chip` del mockup. */
        className="chip min-h-7 min-w-0 justify-center px-1! text-center whitespace-normal! wrap-break-word before:hidden! max-[721px]:min-h-11">
        {nomeDi(k)}
      </button>
    )
  }

  return (
    <div role="group" aria-label={nome} className="min-w-0 rounded-lg border border-line p-3 grid gap-2 content-start">
      <header className="flex flex-wrap items-baseline justify-between gap-x-2">
        <h3 className="text-sm font-medium text-gray-100">{nome}</h3>
        <span className="min-w-0 text-xs text-gray-400">{attivi.length ? attivi.map(nomeDi).join(' · ') : t('modificatori.nessuno')}</span>
      </header>
      {GRUPPI_MODIFICATORI.map(g => (
        <div key={g.id} role="group" aria-labelledby={`${id}-${g.id}`}
          className="grid grid-cols-[80px_minmax(0,1fr)] max-[721px]:grid-cols-1 items-center gap-x-2 gap-y-1">
          <span id={`${id}-${g.id}`} className="text-xs text-gray-400">{t(`modificatori.gruppo.${g.id}`)}</span>
          {/* Cinque colonne sempre (nessun pulsante orfano): se stringe va a capo il nome, nel pulsante */}
          <div className="grid grid-cols-5 max-[721px]:grid-cols-2 gap-1">
            {g.mods.map(chip)}
          </div>
        </div>
      ))}
      <p aria-live="polite" className="min-h-[27px] border-t border-line pt-2 text-xs text-gray-300">
        {descritto ? `${nomeDi(descritto)}: ${t(`modificatori.desc.${descritto}`)}` : t('modificatori.invito')}
      </p>
    </div>
  )
}
