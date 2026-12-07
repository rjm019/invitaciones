import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { usePointerLayers } from '../usePointerLayers'

vi.mock('@/composables/useReducedMotion', () => ({ useReducedMotion: () => ref(false) }))

const Probe = defineComponent({
  setup() {
    const el = ref<HTMLElement | null>(null)
    usePointerLayers(el)
    return () => h('div', { ref: el })
  },
})

describe('usePointerLayers', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('escribe --px y --py al mover el puntero y quita sus escuchas al salir', () => {
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0)
      return 0
    })
    const wrapper = mount(Probe, { attachTo: document.body })
    const el = wrapper.element as HTMLElement
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect
    const move = new Event('pointermove') as PointerEvent
    Object.assign(move, { clientX: 100, clientY: 50 })
    el.dispatchEvent(move)
    expect(Number(el.style.getPropertyValue('--px'))).toBeGreaterThan(0)
    expect(Number(el.style.getPropertyValue('--py'))).toBe(0)

    const remove = vi.spyOn(el, 'removeEventListener')
    wrapper.unmount()
    expect(remove).toHaveBeenCalledWith('pointermove', expect.any(Function))
  })
})
