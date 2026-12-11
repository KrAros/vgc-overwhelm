// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import useCalcStore from '../store/useCalcStore'

/** Avviso verde in basso al centro: non prende il focus e non intercetta i clic. */
export default function Avviso() {
  const testo = useCalcStore(s => s.avviso)
  return (
    <div role="status" className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex justify-center min-[722px]:bottom-6">
      {testo && (
        <span className="flex items-center justify-center gap-2 rounded-[10px] border border-green-500/50 bg-green-950 px-4 py-3 text-xs text-green-200 shadow-2xl max-[721px]:w-full">
          <svg className="size-4 shrink-0 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
          {testo}
        </span>
      )}
    </div>
  )
}
