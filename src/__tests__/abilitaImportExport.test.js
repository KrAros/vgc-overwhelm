import { describe, it, expect } from 'vitest'
import { parseShowdownPaste, teamToShowdown } from '../utils/showdownIO'

// L'export scriveva «Flash-Fire» e l'import non lo riconosceva: l'abilità
// diventava in silenzio la prima della specie.
describe('abilità fra export e import', () => {
  const paste = (a) => `Rillaboom\nAbility: ${a}\n- Fake Out`

  it.each(['Grassy Surge', 'Grassy-Surge'])('importa «%s»', (a) => {
    const { pokemon, warnings } = parseShowdownPaste(paste(a))
    expect(warnings).toEqual([])
    expect(pokemon[0].ability).toBe('grassy-surge')
  })

  it('l\'export scrive il nome con lo spazio', () => {
    const { pokemon } = parseShowdownPaste(paste('Grassy Surge'))
    expect(teamToShowdown(pokemon)).toContain('Ability: Grassy Surge')
  })
})
