import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import RibbonBow from '../RibbonBow.vue'

describe('RibbonBow', () => {
  // Sin ResizeObserver no se hornea: todo queda en línea, que es lo que se recorre aquí.
  beforeEach(() => vi.stubGlobal('ResizeObserver', undefined))
  afterEach(() => vi.unstubAllGlobals())

  it('trae dos lazos, nudo y dos colas, y es decorativo', () => {
    const w = mount(RibbonBow)
    expect(w.attributes('aria-hidden')).toBe('true')
    expect(w.findAll('.rb__loop')).toHaveLength(2)
    expect(w.findAll('.rb__tail')).toHaveLength(2)
    expect(w.find('.rb__knot').exists()).toBe(true)
  })

  it('tied y sway ponen sus clases de estado', () => {
    expect(mount(RibbonBow).find('.rb').classes()).toEqual(expect.arrayContaining(['is-tied']))
    expect(mount(RibbonBow).find('.rb').classes()).not.toContain('is-sway')
    const w = mount(RibbonBow, { props: { tied: false, sway: true } })
    expect(w.find('.rb').classes()).toEqual(expect.arrayContaining(['is-sway']))
    expect(w.find('.rb').classes()).not.toContain('is-tied')
  })

  it('size fija el ancho y tone pisa el color del listón', () => {
    const w = mount(RibbonBow, { props: { size: '9rem', tone: '#7fa8c9' } })
    const style = w.find('.rb').attributes('style') ?? ''
    expect(style).toContain('width: 9rem')
    expect(style).toContain('--bow-color: #7fa8c9')
    expect(style).toContain('--bow-color-dark')
  })

  it('cada moño lleva su propio filtro (sin ids repetidos)', () => {
    const w = mount({
      components: { RibbonBow },
      template: '<div><RibbonBow /><RibbonBow /></div>',
    })
    const [a, b] = w.findAll('filter').map((f) => f.attributes('id'))
    expect(a).toBeTruthy()
    expect(a).not.toBe(b)
  })

  it('nada se anima dentro de un svg y ningún filtro envuelve algo que se mueve', { timeout: 30000 }, () => {
    const w = mount(RibbonBow, { props: { sway: true } })
    const root = w.element as Element
    for (const c of ['rb__tail', 'rb__tail-sway', 'rb__loop', 'rb__loop-sway', 'rb__knot']) {
      const nodes = root.querySelectorAll(`.${c}`)
      expect(nodes.length, c).toBeGreaterThan(0)
      for (const n of nodes) expect(n.tagName, c).toBe('DIV')
      expect(root.querySelectorAll(`svg .${c}`).length, c).toBe(0)
    }
    expect(root.querySelectorAll('[filter]').length).toBe(root.querySelectorAll('.rb-piece [filter]').length)
    expect(root.querySelectorAll('[filter] .rb-node, .rb-piece .rb-node').length).toBe(0)
    expect(w.findAll('.rb-piece').every((p) => p.find('svg').attributes('viewBox')?.split(' ').length === 4)).toBe(true)
    expect(w.find('.rb__knot').attributes('style')).toContain('transform-origin: 50%')
  })

  it('solid pone el listón opaco con brillo en degradado; sin solid no hay nada de eso', () => {
    const solid = mount(RibbonBow, { props: { solid: true } })
    expect(solid.find('.rb').classes()).toContain('rb--solid')
    expect(solid.findAll('.sheen')).toHaveLength(5)
    expect(solid.findAll('linearGradient').length).toBeGreaterThan(0)
    const plain = mount(RibbonBow)
    expect(plain.find('.rb').classes()).not.toContain('rb--solid')
    expect(plain.findAll('.sheen')).toHaveLength(0)
  })
})
