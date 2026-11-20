import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CribMobile from '../CribMobile.vue'

describe('CribMobile', () => {
  // Sin ResizeObserver no se hornea: todo queda en línea, que es lo que se recorre aquí.
  beforeEach(() => vi.stubGlobal('ResizeObserver', undefined))
  afterEach(() => vi.unstubAllGlobals())

  it('cuelga cinco piezas del aro y es decorativo', () => {
    const w = mount(CribMobile)
    expect(w.attributes('aria-hidden')).toBe('true')
    expect(w.find('.cm__art').attributes('aria-hidden')).toBe('true')
    expect(w.findAll('.cm__swing')).toHaveLength(5)
    expect(w.findAll('.cm__untwist')).toHaveLength(5)
  })

  it('gira solo con playing y size fija el ancho', () => {
    expect(mount(CribMobile).find('.cm').classes()).not.toContain('is-playing')
    const w = mount(CribMobile, { props: { playing: true, size: '18rem' } })
    expect(w.find('.cm').classes()).toContain('is-playing')
    expect(w.find('.cm').attributes('style')).toContain('width: 18rem')
  })

  it('acepta un slot encima (el botón del reproductor) y entonces ya no se oculta entero', () => {
    const w = mount(CribMobile, { slots: { default: '<button class="play">Tocar</button>' } })
    expect(w.find('.cm__slot .play').exists()).toBe(true)
    expect(w.attributes('aria-hidden')).toBeUndefined()
    expect(w.find('.cm__art').attributes('aria-hidden')).toBe('true')
  })

  it('nada se anima dentro de un svg y ningún filtro envuelve algo que se mueve', { timeout: 30000 }, () => {
    const w = mount(CribMobile, { props: { playing: true } })
    const root = w.element as Element
    for (const c of ['cm__twist-wrap', 'cm__twist', 'cm__untwist', 'cm__swing']) {
      const nodes = root.querySelectorAll(`.${c}`)
      expect(nodes.length, c).toBeGreaterThan(0)
      for (const n of nodes) expect(n.tagName, c).toBe('DIV')
      expect(root.querySelectorAll(`svg .${c}`).length, c).toBe(0)
    }
    expect(root.querySelectorAll('[filter]').length).toBe(root.querySelectorAll('.cm-piece [filter]').length)
    expect(root.querySelectorAll('[filter] .cm-node, .cm-piece .cm-node').length).toBe(0)
    // cada pieza conserva su ritmo propio
    expect(w.find('.cm__swing').attributes('style')).toContain('--dur')
  })
})
