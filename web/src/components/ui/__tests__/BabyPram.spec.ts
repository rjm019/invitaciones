import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BabyPram from '../BabyPram.vue'

describe('BabyPram', () => {
  // Sin ResizeObserver no se hornea: todo queda en línea, que es lo que se recorre aquí.
  beforeEach(() => vi.stubGlobal('ResizeObserver', undefined))
  afterEach(() => vi.unstubAllGlobals())

  it('trae cuerpo, capota con varillas, moñito y dos ruedas de rayos, y es decorativa', () => {
    const w = mount(BabyPram)
    expect(w.attributes('aria-hidden')).toBe('true')
    expect(w.find('.bp__body').exists()).toBe(true)
    expect(w.find('.bp__hood').exists()).toBe(true)
    expect(w.find('.bp__bow').exists()).toBe(true)
    expect(w.findAll('.rib')).toHaveLength(3)
    expect(w.findAll('.bp__wheel')).toHaveLength(2)
  })

  it('rueda solo con rolling y size fija el ancho', () => {
    expect(mount(BabyPram).find('.bp').classes()).not.toContain('is-rolling')
    const w = mount(BabyPram, { props: { rolling: true, size: '20rem' } })
    expect(w.find('.bp').classes()).toContain('is-rolling')
    expect(w.find('.bp').attributes('style')).toContain('width: 20rem')
  })

  it('nada se anima dentro de un svg y ningún filtro envuelve algo que se mueve', { timeout: 30000 }, () => {
    const w = mount(BabyPram, { props: { rolling: true } })
    const root = w.element as Element
    for (const c of ['bp__body', 'bp__hood', 'bp__bow', 'bp__wheel']) {
      const nodes = root.querySelectorAll(`.${c}`)
      expect(nodes.length, c).toBeGreaterThan(0)
      for (const n of nodes) expect(n.tagName, c).toBe('DIV')
      expect(root.querySelectorAll(`svg .${c}`).length, c).toBe(0)
    }
    expect(root.querySelectorAll('[filter]').length).toBe(root.querySelectorAll('.bp-piece [filter]').length)
    expect(root.querySelectorAll('[filter] .bp-node, .bp-piece .bp-node').length).toBe(0)
    // cada rueda gira desde su centro: (112, 220) en la caja 20 8 290 262
    expect(w.find('.bp__wheel--a').attributes('style')).toContain(`transform-origin: ${(92 / 290) * 100}% ${(212 / 262) * 100}%`)
  })
})
