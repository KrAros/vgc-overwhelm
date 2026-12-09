// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

// Icone a tratto del mockup approvato; il colore lo dà il Chip (`currentColor`).
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }

export const IconaAbilita = () => (
  <svg {...base}><g transform="rotate(32 12 13)"><rect x="9.5" y="1.5" width="5" height="3" rx="1" /><path d="M10 4.5V7M14 4.5V7" /><rect x="6.5" y="7" width="11" height="15" rx="4.5" /><path d="M6.5 14c1.8-1.6 3.6 1.6 5.5 0s3.7-1.6 5.5 0" /><path d="M6.5 10.5h11" /></g></svg>
)
export const IconaNatura = () => (
  <svg {...base} strokeWidth={1.6}><path d="M11 3c3 0 6 2 6 5-3 0-6-2-6-5zM11.5 3.5l4 3.5" /><path d="M3 12c0-4 3-6 7-6 0 4-3 7-7 6zM3.5 11.5l5-3.5" /><path d="M13 10c3-2 7-1 8 2-3 2-7 1-8-2zM14 10.5l5 1.5" /><path d="M8 21c-2-5 0-9 6-10 1 5-1 9-6 10zM9 19l4-6" /><path d="M8 21l-4 1" /></svg>
)
export const IconaStrumento = () => (
  <svg {...base}><path d="M10 5V3.5h4V5" /><path d="M6 10a5 5 0 015-5h2a5 5 0 015 5v9a2 2 0 01-2 2H8a2 2 0 01-2-2z" /><path d="M6 12.5h12" /><rect x="9" y="15" width="6" height="4" rx="1" /></svg>
)
export const IconaSet = () => (
  <svg {...base}><rect x="5" y="4" width="14" height="17" rx="2.5" /><path d="M9 4V3h6v1M8.5 10h7M8.5 14h7M8.5 18h4" /></svg>
)
export const IconaStato = () => (
  <svg {...base} strokeWidth={1.8}><path d="M3 12h4l2.2-6 4.6 12 2.2-6H21" /></svg>
)

// Categoria della mossa: fisico (stella), speciale (bersaglio), stato (onda).
export const IconaCategoria = ({ categoria }) => (
  <svg {...base} strokeWidth={1.8}>
    {categoria === 0 ? <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" />
      : categoria === 1 ? <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></>
      : <path d="M4 12c2-4 4-4 6 0s4 4 6 0 2-2 4 0" />}
  </svg>
)

// Un tratto per stato (mockup); il primo è il battito di IconaStato.
const D = { healthy: 'M3 12h4l2.2-6 4.6 12 2.2-6H21', burned: 'M12 2.5c.8 3.2 5.5 5.3 5.5 10.5a5.5 5.5 0 01-11 0c0-2.6 1.3-4.3 2.8-5.5.2 1.8 1 2.8 2.2 3 .3-2.6-.2-5.3.5-8zM12 21a2.3 2.3 0 01-2.3-2.3c0-1.3 1-2.2 2.3-3.5 1.3 1.3 2.3 2.2 2.3 3.5A2.3 2.3 0 0112 21z', paralyzed: 'M13.5 3L5.5 13.5h6L10.5 21l8-10.5h-6z', poisoned: 'M12 3c3 4 6 7 6 11a6 6 0 01-12 0c0-4 3-7 6-11zM13.6 14.5a1.6 1.6 0 10-3.2 0 1.6 1.6 0 003.2 0z', 'badly-poisoned': 'M10 4c2.6 3.4 5 6 5 9.5a5 5 0 01-10 0C5 10 7.4 7.4 10 4zM17.5 4c1.2 1.6 2.5 3 2.5 4.6a2.5 2.5 0 01-5 0c0-1.6 1.3-3 2.5-4.6z', asleep: 'M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10zM14 3.5h4l-4 4.5h4' }
export const IconaStatoVoce = ({ stato }) => (
  <svg {...base} width={18} height={18} aria-hidden="true" className="text-teal-400"><path d={D[stato]} /></svg>
)
