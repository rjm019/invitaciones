import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import RibbonGarland from '../RibbonGarland.vue'

describe('RibbonGarland', () => {
  it('trae el nudo, dos lazos, dos lados con hojas y bayas, y una margarita; es decorativo', () => {
    const w = mount(RibbonGarland)
    expect(w.attributes('aria-hidden')).toBe('true')
    expect(w.find('.rg__knot').exists()).toBe(true)
    expect(w.findAll('.rg__loop')).toHaveLength(2)
    expect(w.findAll('.rg__side')).toHaveLength(2)
    expect(w.findAll('.rg__curl')).toHaveLength(2)
    expect(w.findAll('.rg__foliage')).toHaveLength(2)
    expect(w.findAll('.rg__leaf').length).toBeGreaterThan(20)
    expect(w.findAll('.berry').length).toBeGreaterThan(6)
    expect(w.find('.rg__daisy').exists()).toBe(true)
  })

  it('tied y sway ponen sus clases de estado', () => {
    expect(mount(RibbonGarland).find('.rg').classes()).toContain('is-tied')
    expect(mount(RibbonGarland).find('.rg').classes()).not.toContain('is-sway')
    const w = mount(RibbonGarland, { props: { tied: false, sway: true } })
    expect(w.find('.rg').classes()).toContain('is-sway')
    expect(w.find('.rg').classes()).not.toContain('is-tied')
  })

  it('size lg estira el dibujo hacia abajo y tone pisa el color del listón', () => {
    const md = mount(RibbonGarland)
    const lg = mount(RibbonGarland, { props: { size: 'lg', tone: '#7fa8c9' } })
    expect(lg.find('.rg').classes()).toContain('rg--lg')
    const h = (w: typeof md) => Number(w.find('.rg__box').attributes('style')?.match(/aspect-ratio:\s*1000\s*\/\s*(\d+)/)?.[1])
    expect(h(md)).toBe(350)
    expect(h(lg)).toBeGreaterThan(h(md))
    expect(lg.find('.rg').attributes('style')).toContain('--bow-color: #7fa8c9')
  })

  // Recorre todo el dibujo en el DOM simulado: con la suite completa en paralelo puede pasar de 5 s.
  it('nada se anima dentro de un svg y ningún filtro envuelve algo que se mueve', { timeout: 30000 }, () => {
    const w = mount(RibbonGarland, { props: { sway: true } })
    const root = w.element as Element
    const animated = ['rg__loop', 'rg__loop-sway', 'rg__side', 'rg__sway', 'rg__curl', 'rg__leaf', 'rg__wag', 'rg__daisy', 'rg__daisy-sway', 'rg__knot']
    for (const c of animated) {
      const nodes = root.querySelectorAll(`.${c}`)
      expect(nodes.length, c).toBeGreaterThan(0)
      for (const n of nodes) expect(n.tagName, c).toBe('DIV')
      // ninguno vive dentro de un svg
      expect(root.querySelectorAll(`svg .${c}`).length, c).toBe(0)
    }
    // los filtros solo están en piezas, y ninguna pieza contiene un nodo animado
    expect(root.querySelectorAll('[filter]').length).toBe(root.querySelectorAll('.rg-piece [filter]').length)
    expect(root.querySelectorAll('[filter] .rg-node, .rg-piece .rg-node').length).toBe(0)
    // cada pieza en su ventana, con su origen de giro en la caja
    expect(w.findAll('.rg-piece').every((p) => p.attributes('viewBox')?.split(' ').length === 4)).toBe(true)
    expect(w.find('.rg__knot').attributes('style')).toContain('transform-origin: 50%')
  })

  it('cada guirnalda lleva su propio filtro (sin ids repetidos)', () => {
    const w = mount({
      components: { RibbonGarland },
      template: '<div><RibbonGarland /><RibbonGarland /></div>',
    })
    const ids = w.findAll('filter').map((f) => f.attributes('id'))
    expect(ids.every(Boolean)).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('el filtro de cada pieza lleva la región de su caja, no la de todo el dibujo', () => {
    const w = mount(RibbonGarland)
    const regions = new Map(
      w.findAll('filter').map((f) => [f.attributes('id')!.replace(/^.*-(?=[a-z]+$)/, ''), Number(f.attributes('width'))]),
    )
    for (const piece of ['loop', 'ribbon', 'curl', 'stem', 'knot']) {
      expect(regions.has(piece), piece).toBe(true)
    }
    // el listón en guirnalda es la pieza más ancha y ninguna llega a los 1120 del filtro único anterior
    expect(Math.max(...regions.values())).toBeLessThan(1120)
    expect(regions.get('knot')!).toBeLessThan(200)
    // cada pieza usa su filtro
    expect(w.find('.rg__knot [filter]').attributes('filter')).toMatch(/-knot\)$/)
    expect(w.find('.rg__curl [filter]').attributes('filter')).toMatch(/-curl\)$/)
  })
})
