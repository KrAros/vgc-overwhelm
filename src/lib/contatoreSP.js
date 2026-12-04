// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 KrAros

import { MAX_SP_TOTAL } from './rules.js'

/** Stato del contatore SP: 'pieno' (= 66), 'sopra' (> 66, ambra), 'sotto' (< 66, grigio). */
export const statoContatoreSP = (totale) =>
  totale === MAX_SP_TOTAL ? 'pieno' : totale > MAX_SP_TOTAL ? 'sopra' : 'sotto'
