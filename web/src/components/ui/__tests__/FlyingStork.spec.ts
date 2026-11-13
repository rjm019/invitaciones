import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import FlyingStork from '../FlyingStork.vue'

describe('FlyingStork', () => {
  it('trae dos alas, el bultito colgado y es decorativo', () => {
    const w = mount(FlyingStork)
    expect(w.attributes('aria-hidden')).toBe('true')
    expect(w.findAll('.fs__wing')).toHaveLength(2)
    expect(w.find('.fs__bundle').exists()).toBe(true)
    expect(w.find('.fs__bob').exists()).toBe(true)
  })

  it('flying y flip ponen sus clases de estado y size fija el ancho', () => {
    expect(mount(FlyingStork).find('.fs').classes()).not.toContain('is-flying')
    const w = mount(FlyingStork, { props: { flying: true, flip: true, size: '6rem' } })
    expect(w.find('.fs').classes()).toEqual(expect.arrayContaining(['is-flying', 'fs--flip']))
    expect(w.find('.fs').attributes('style')).toContain('width: 6rem')
  })

  it('cada cigüeña lleva su propio filtro (sin ids repetidos)', () => {
    const w = mount({
      components: { FlyingStork },
      template: '<div><FlyingStork /><FlyingStork /></div>',
    })
    const [a, b] = w.findAll('filter').map((f) => f.attributes('id'))
    expect(a).toBeTruthy()
    expect(a).not.toBe(b)
  })

  it('nada se anima dentro de un svg y ningún filtro envuelve algo que se mueve', { timeout: 30000 }, () => {
    const w = mount(FlyingStork, { props: { flying: true, flip: true } })
    const root = w.element as Element
    for (const c of ['fs__art', 'fs__bob', 'fs__wing', 'fs__bundle']) {
      const nodes = root.querySelectorAll(`.${c}`)
      expect(nodes.length, c).toBeGreaterThan(0)
      for (const n of nodes) expect(n.tagName, c).toBe('DIV')
      expect(root.querySelectorAll(`svg .${c}`).length, c).toBe(0)
    }
    expect(root.querySelectorAll('[filter]').length).toBe(root.querySelectorAll('.fs-piece [filter]').length)
    expect(root.querySelectorAll('[filter] .fs-node, .fs-piece .fs-node').length).toBe(0)
    // el recorte del ala vive en el svg compartido y cada ala lo usa dentro de su pieza
    expect(root.querySelectorAll('.fs__defs clipPath').length).toBe(1)
    expect(root.querySelectorAll('.fs-piece [clip-path]').length).toBe(2)
    // el volteo va por fuera de lo que se mueve
    expect(w.find('.fs__art').attributes('style')).toContain('scaleX(-1)')
    expect(w.find('.fs__wing').attributes('style')).toContain('transform-origin')
  })
})
