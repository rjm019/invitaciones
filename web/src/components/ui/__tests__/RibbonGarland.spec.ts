import { mount } from '@vue/test-utils'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import RibbonGarland from '../RibbonGarland.vue'

describe('RibbonGarland', () => {
  // Sin ResizeObserver no se hornea: todo queda en línea, que es lo que se recorre aquí.
  beforeEach(() => vi.stubGlobal('ResizeObserver', undefined))
  afterEach(() => vi.unstubAllGlobals())

  it('trae el nudo, dos lazos, dos lados con cola, hojas y bayas, y dos margaritas; es decorativo', () => {
    const w = mount(RibbonGarland)
    expect(w.attributes('aria-hidden')).toBe('true')
    expect(w.findAll('.rg__knot')).toHaveLength(1)
    expect(w.findAll('.rg__loop')).toHaveLength(2)
    expect(w.findAll('.rg__side')).toHaveLength(2)
    expect(w.findAll('.rg__curl')).toHaveLength(2)
    expect(w.findAll('.rg__daisy')).toHaveLength(2)
    // 22 hojas y 3 racimos por lado
    expect(w.findAll('.rg__leaf')).toHaveLength(50)
    expect(w.findAll('.berry').length).toBeGreaterThan(6)
  })

  it('cada pieza es un solo nodo en su ventana: listón, cola y rama por lado, y 61 en total', () => {
    const w = mount(RibbonGarland)
    expect(w.findAll('.rg-piece')).toHaveLength(61)
    for (const side of w.findAll('.rg__side')) {
      expect(side.findAll(':scope > .rg-piece')).toHaveLength(2 + 25 + 1)
      expect(side.findAll('.rg__curl')).toHaveLength(1)
    }
    // sin nodos intermedios: ni vaivén aparte ni contenedor de follaje
    expect(w.find('.rg__sway, .rg__wag, .rg__loop-sway, .rg__daisy-sway, .rg__foliage').exists()).toBe(false)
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
  it('nada animado es un elemento SVG y ningún filtro envuelve algo que se mueve', { timeout: 30000 }, () => {
    const w = mount(RibbonGarland, { props: { sway: true } })
    const root = w.element as Element
    const animated = ['rg__loop', 'rg__side', 'rg__curl', 'rg__leaf', 'rg__daisy', 'rg__knot']
    for (const c of animated) {
      const nodes = root.querySelectorAll(`.${c}`)
      expect(nodes.length, c).toBeGreaterThan(0)
      for (const n of nodes) expect(n instanceof SVGElement, c).toBe(false)
      // ninguno vive dentro de un svg
      expect(root.querySelectorAll(`svg .${c}`).length, c).toBe(0)
    }
    // los filtros solo están en el dibujo de cada pieza, y ninguna pieza contiene un nodo animado
    expect(root.querySelectorAll('[filter]').length).toBe(root.querySelectorAll('.rg-piece [filter]').length)
    expect(root.querySelectorAll('.rg-piece .rg-piece, [filter] .rg-node').length).toBe(0)
  })

  it('el origen de giro va en línea, en % de la ventana de cada imagen', () => {
    const w = mount(RibbonGarland)
    const origin = (sel: string) => w.find(sel).attributes('style')?.match(/transform-origin:\s*([\d.]+)%\s+([\d.]+)%/)
    // lados: desde el nudo, en % de la caja entera
    expect(origin('.rg__side')?.[1]).toBe('50')
    for (const sel of ['.rg__knot', '.rg__curl', '.rg__leaf', '.rg__daisy', '.rg__loop--r']) {
      const m = origin(sel)
      expect(m, sel).not.toBeNull()
      expect(Number(m![1]), sel).toBeGreaterThanOrEqual(0)
      expect(Number(m![1]), sel).toBeLessThanOrEqual(100)
      expect(Number(m![2]), sel).toBeGreaterThanOrEqual(0)
      expect(Number(m![2]), sel).toBeLessThanOrEqual(100)
    }
    // cada pieza lleva su ventana
    expect(w.findAll('svg[viewBox]').every((s) => s.attributes('viewBox')?.split(' ').length === 4)).toBe(true)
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
