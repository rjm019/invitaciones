// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { tintBrowser } from '../browserTintService'

const meta = () => document.querySelector('meta[name="theme-color"]')

afterEach(() => {
  meta()?.remove()
  document.body.removeAttribute('style')
  document.documentElement.removeAttribute('style')
})

describe('tintBrowser', () => {
  it('pinta el fondo y theme-color, y al restaurar quita lo que puso', () => {
    const restore = tintBrowser(document, 'rgb(23, 3, 5)')
    expect(document.body.style.backgroundColor).toBe('rgb(23, 3, 5)')
    expect(document.documentElement.style.backgroundColor).toBe('rgb(23, 3, 5)')
    expect(meta()?.getAttribute('content')).toBe('rgb(23, 3, 5)')
    restore()
    expect(document.body.style.backgroundColor).toBe('')
    expect(meta()).toBeNull()
  })

  it('respeta el theme-color y el fondo que ya había', () => {
    document.head.insertAdjacentHTML('beforeend', '<meta name="theme-color" content="#ffffff">')
    document.body.style.backgroundColor = 'rgb(1, 2, 3)'
    tintBrowser(document, 'rgb(23, 3, 5)')()
    expect(meta()?.getAttribute('content')).toBe('#ffffff')
    expect(document.body.style.backgroundColor).toBe('rgb(1, 2, 3)')
  })

  it('sin color no toca nada', () => {
    tintBrowser(document, 'rgba(0, 0, 0, 0)')
    expect(meta()).toBeNull()
    expect(document.body.style.backgroundColor).toBe('')
  })
})
