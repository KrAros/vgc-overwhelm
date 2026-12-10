// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { GRUPPI_MODIFICATORI, NOME_MODIFICATORE, attiviDelLato, gruppoAperto } from '../lib/modificatori'

/**
 * Il riquadro dei modificatori di UNA squadra (S3, mockup A-v2): un blocco
 * richiudibile la cui intestazione elenca gli attivi, i chip raggruppati per
 * lato, una riga che descrive il chip sotto il puntatore o il focus.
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
  const [alleatoAperto, setAlleatoAperto] = useState(false)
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
        className="chip min-h-7 before:hidden! max-[721px]:min-h-11 max-[721px]:px-3.5">
        {nomeDi(k)}
      </button>
    )
  }

  return (
    // Nessun riquadro intorno alla squadra: nel mockup (`.tm`) le due colonne stanno direttamente nella card.
    <div role="group" aria-label={nome} className="min-w-0">
      <details className="group/team">
        <summary className="flex min-h-8 cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden gap-2 text-xs max-[721px]:min-h-11">
          <span aria-hidden="true" className="text-gray-100 group-open/team:rotate-90">▸</span>
          <h3 className="font-medium text-gray-300">{nome}</h3>
          <span className="min-w-0 text-gray-400">{attivi.length ? attivi.map(nomeDi).join(' · ') : t('modificatori.nessuno')}</span>
        </summary>
        <div className="mt-2 grid gap-2">
          {GRUPPI_MODIFICATORI.map(g => g.chiuso ? (
            // React non tocca `open` se il valore non cambia: chi lo richiude a mano lo trova richiuso.
            <details key={g.id} className="group/gr" open={alleatoAperto || gruppoAperto(g, attivi)}
              onToggle={e => setAlleatoAperto(e.currentTarget.open)}>
              <summary className="flex min-h-8 cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden gap-1.5 text-xs text-gray-400 max-[721px]:min-h-11">
                <span aria-hidden="true" className="group-open/gr:rotate-90">▸</span>
                <span id={`${id}-${g.id}`}>{t(`modificatori.gruppo.${g.id}`)}</span>
              </summary>
              <div role="group" aria-labelledby={`${id}-${g.id}`} className="mt-1 flex flex-wrap items-center gap-1 max-[721px]:gap-2">
                {g.mods.map(chip)}
              </div>
            </details>
          ) : (
            <div key={g.id} role="group" aria-labelledby={`${id}-${g.id}`} className="flex flex-wrap items-center gap-1 max-[721px]:gap-2">
              <span id={`${id}-${g.id}`} className="w-[72px] shrink-0 text-xs text-gray-400">{t(`modificatori.gruppo.${g.id}`)}</span>
              {g.mods.map(chip)}
            </div>
          ))}
          <p aria-live="polite" className="min-h-[18px] text-xs text-gray-300">
            {descritto ? `${nomeDi(descritto)}: ${t(`modificatori.desc.${descritto}`)}` : t('modificatori.invito')}
          </p>
        </div>
      </details>
    </div>
  )
}
