import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import RibbonThread from '../RibbonThread.vue'

const observers: { disconnect: ReturnType<typeof vi.fn> }[] = []
class FakeResize {
  disconnect = vi.fn()
  observe = vi.fn()
  constructor(public cb: () => void) {
    observers.push(this)
  }
}
afterEach(() => {
  vi.unstubAllGlobals()
  observers.length = 0
})

function rect(top: number, height = 400, left = 0, width = 390) {
  return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() {} }
}

function mountGrid() {
  vi.stubGlobal('ResizeObserver', FakeResize)
  const Host = defineComponent({
    render: () =>
      h('main', { class: 'grid' }, [
        h(RibbonThread, { initials: 'AB' }),
        h('div', { class: 'run', 'data-thread-start': '' }),
        h('div', { class: 'run' }),
        h('div', { class: 'run', 'data-thread-pin': '' }),
        h('div', { class: 'run' }, [h('i', { 'data-thread-end': '' })]),
      ]),
  })
  const w = mount(Host, { attachTo: document.body })
  const grid = w.element as HTMLElement
  const tops = [0, 500, 1000, 1500]
  const runs = grid.querySelectorAll('.run')
  runs.forEach((el, i) => (el.getBoundingClientRect = () => rect(tops[i]) as DOMRect))
  grid.getBoundingClientRect = () => rect(0, 2000) as DOMRect
  ;(grid.querySelector('[data-thread-start]') as HTMLElement).getBoundingClientRect = () => rect(80, 0, 50, 0) as DOMRect
  ;(grid.querySelector('[data-thread-end]') as HTMLElement).getBoundingClientRect = () => rect(1500, 0, 90, 0) as DOMRect
  return w
}

describe('RibbonThread', () => {
  it('mide las anclas y pinta el listón atrás y el cruce con su lacre adelante', async () => {
    const w = mountGrid()
    await new Promise((r) => setTimeout(r, 80))
    expect(w.findAll('.ribbon-thread__layer--back path')).toHaveLength(4)
    expect(w.findAll('.ribbon-thread__layer--front .ribbon-thread__svg path')).toHaveLength(10) // arranque y puente del pin (4 trazos cada uno) + 2 dobleces
    expect(w.findAll('.ribbon-thread__fold')).toHaveLength(2)
    expect(w.findAll('.ribbon-thread__seal')).toHaveLength(1)
    expect(w.find('.ribbon-thread').attributes('aria-hidden')).toBe('true')
    w.unmount()
  })

  it('al desmontar suelta los observadores', async () => {
    const w = mountGrid()
    await new Promise((r) => setTimeout(r, 20))
    w.unmount()
    expect(observers.every((o) => o.disconnect.mock.calls.length > 0)).toBe(true)
  })

  it('sin punto de arranque no dibuja nada', async () => {
    vi.stubGlobal('ResizeObserver', FakeResize)
    const w = mount(defineComponent({ render: () => h('main', [h(RibbonThread)]) }), { attachTo: document.body })
    await new Promise((r) => setTimeout(r, 40))
    expect(w.find('svg').exists()).toBe(false)
    w.unmount()
  })

  it('si la sección trae un ojal, el tramo delantero pasa por él y no por toda la sección', async () => {
    vi.stubGlobal('ResizeObserver', FakeResize)
    const Host = defineComponent({
      render: () =>
        h('main', { class: 'grid' }, [
          h(RibbonThread),
          h('div', { class: 'run', 'data-thread-start': '' }),
          h('div', { class: 'run', 'data-thread-front': '' }, [h('i', { class: 'eye', 'data-thread-front': '' })]),
          h('div', { class: 'run' }, [h('i', { 'data-thread-end': '' })]),
        ]),
    })
    const w = mount(Host, { attachTo: document.body })
    const grid = w.element as HTMLElement
    grid.getBoundingClientRect = () => rect(0, 2000) as DOMRect
    const runs = grid.querySelectorAll('.run')
    ;(runs[0] as HTMLElement).getBoundingClientRect = () => rect(80, 0, 50, 0) as DOMRect
    ;(runs[1] as HTMLElement).getBoundingClientRect = () => rect(500, 600) as DOMRect
    ;(grid.querySelector('.eye') as HTMLElement).getBoundingClientRect = () => rect(700, 18, 186, 18) as DOMRect
    ;(grid.querySelector('[data-thread-end]') as HTMLElement).getBoundingClientRect = () => rect(1500, 0, 90, 0) as DOMRect
    await new Promise((r) => setTimeout(r, 80))
    // El tramo del ojal cruza por x = 195 (el centro del ojal) y nada de la sección entera.
    const fronts = w.findAll('.ribbon-thread__layer--front .ribbon-thread__body').map((p) => p.attributes('d'))
    expect(fronts.some((d) => d?.includes('195 709'))).toBe(true)
    w.unmount()
  })
})
