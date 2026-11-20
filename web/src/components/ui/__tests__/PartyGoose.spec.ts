import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PartyGoose from '../PartyGoose.vue'

describe('PartyGoose', () => {
  // Sin ResizeObserver no se hornea: todo queda en línea, que es lo que se recorre aquí.
  beforeEach(() => vi.stubGlobal('ResizeObserver', undefined))
  afterEach(() => vi.unstubAllGlobals())

  it('trae cuerpo, cabeza con gorro, moño y dos patas, y es decorativo', () => {
    const w = mount(PartyGoose)
    expect(w.attributes('aria-hidden')).toBe('true')
    expect(w.find('.pg__torso').exists()).toBe(true)
    expect(w.find('.pg__head').exists()).toBe(true)
    expect(w.find('.pg__bow').exists()).toBe(true)
    expect(w.findAll('.pg__leg')).toHaveLength(2)
  })

  it('walking y flip ponen sus clases de estado', () => {
    expect(mount(PartyGoose).find('.pg').classes()).not.toContain('is-walking')
    const w = mount(PartyGoose, { props: { walking: true, flip: true } })
    expect(w.find('.pg').classes()).toEqual(expect.arrayContaining(['is-walking', 'pg--flip']))
  })

  it('balloons pone de 0 a 3 globos y acota lo que se salga', () => {
    expect(mount(PartyGoose).findAll('.pg__balloon')).toHaveLength(0)
    expect(mount(PartyGoose, { props: { balloons: 2 } }).findAll('.pg__balloon')).toHaveLength(2)
    expect(mount(PartyGoose, { props: { balloons: 9 } }).findAll('.pg__balloon')).toHaveLength(3)
    expect(mount(PartyGoose, { props: { balloons: -1 } }).findAll('.pg__balloon')).toHaveLength(0)
  })

  it('pose sitting dibuja al gansito sentado, con patas, moño, cabeza y globos', () => {
    expect(mount(PartyGoose).find('.pg').classes()).not.toContain('pg--sit')
    const w = mount(PartyGoose, { props: { pose: 'sitting', balloons: 2 } })
    expect(w.find('.pg').classes()).toContain('pg--sit')
    expect(w.find('.pg__head').exists()).toBe(true)
    expect(w.find('.pg__bow').exists()).toBe(true)
    expect(w.findAll('.pg__bow-tail')).toHaveLength(2)
    expect(w.findAll('.pg__leg')).toHaveLength(2)
    expect(w.findAll('.pg__balloon')).toHaveLength(2)
    expect(w.find('.pg__lid').exists()).toBe(true)
  })

  it('nada se anima dentro de un svg y ningún filtro envuelve algo que se mueve', { timeout: 30000 }, () => {
    const poses: { props: InstanceType<typeof PartyGoose>['$props']; animated: string[] }[] = [
      { props: { walking: true, balloons: 3, flip: true }, animated: ['pg__art', 'pg__balloon', 'pg__leg', 'pg__torso', 'pg__bow', 'pg__head'] },
      {
        props: { pose: 'sitting', balloons: 3, walking: true, flip: true },
        animated: ['pg__art', 'pg__balloon', 'pg__bow', 'pg__bow-tail', 'pg__head', 'pg__lid'],
      },
    ]
    for (const { props, animated } of poses) {
      const w = mount(PartyGoose, { props })
      const root = w.element as Element
      for (const c of animated) {
        const nodes = root.querySelectorAll(`.${c}`)
        expect(nodes.length, c).toBeGreaterThan(0)
        for (const n of nodes) expect(n.tagName, c).toBe('DIV')
        expect(root.querySelectorAll(`svg .${c}`).length, c).toBe(0)
      }
      expect(root.querySelectorAll('[filter]').length).toBe(root.querySelectorAll('.pg-piece [filter]').length)
      expect(root.querySelectorAll('[filter] .pg-node, .pg-piece .pg-node').length).toBe(0)
      // el volteo va por fuera de lo que se mueve
      expect(w.find('.pg__art').attributes('style')).toContain('scaleX(-1)')
    }
  })
})
