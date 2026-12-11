// @vitest-environment jsdom
// Popup con clic veri (jsdom): apre il chip, sceglie una voce, il popup si chiude.
// Gli altri test dei popup sono SSR e non possono cliccare (apertoIniziale).
import { describe, it, expect, afterEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import '../i18n.js'
import ScegliChip from '../components/editor/ScegliChip.jsx'
import { MoveSearch } from '../components/editor/SearchSelects.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
let radice, contenitore
const monta = (el) => {
  contenitore = document.createElement('div')
  document.body.appendChild(contenitore)
  radice = createRoot(contenitore)
  act(() => radice.render(el))
}
afterEach(() => { act(() => radice.unmount()); contenitore.remove() })
const clic = (el) => act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })) })
const scrivi = (input, v) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, v)
  input.dispatchEvent(new Event('input', { bubbles: true }))
})
const dialogo = () => document.querySelector('[role="dialog"]')

describe('ScegliChip: clic reale', () => {
  const opzioni = [{ chiave: 'a', etichetta: 'Alfa' }, { chiave: 'b', etichetta: 'Beta' }]
  it('chiuso all’inizio; il clic sul chip apre; la voce sceglie e chiude', () => {
    const scelte = []
    monta(<ScegliChip icona={<i />} nome="Natura" valore="Alfa" opzioni={opzioni} selezionato="a" onScegli={(k) => scelte.push(k)} />)
    expect(dialogo()).toBeNull()
    clic(document.querySelector('button[aria-haspopup]'))
    expect(dialogo()).not.toBeNull()
    clic(document.querySelector('[role="option"][data-valore="b"]'))
    expect(scelte).toEqual(['b'])
    expect(dialogo()).toBeNull()
  })
})

describe('MoveSearch: Cadutamassi dal popup', () => {
  it('cerca, evidenzia la voce, «Scegli» chiama onChange con la chiave', () => {
    const scelte = []
    monta(<MoveSearch value={null} onChange={(m) => scelte.push(m)} placeholder="Mossa" ability={null} />)
    clic(document.querySelector('button[aria-haspopup]'))
    scrivi(dialogo().querySelector('input'), 'rock blast')
    clic(dialogo().querySelector('[role="option"][data-valore="rock blast"]'))
    expect(scelte).toEqual([]) // con l'anteprima il clic sulla voce non sceglie ancora
    const scegli = [...dialogo().querySelectorAll('button')].at(-1)
    clic(scegli)
    expect(scelte).toEqual(['rock blast'])
    expect(dialogo()).toBeNull()
  })
})
