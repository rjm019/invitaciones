import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, type Ref } from 'vue'
import { mount } from '@vue/test-utils'
import { useCountdown } from '../useCountdown'
import { provideSectionState } from '../useSectionState'

const STARTS = '2030-01-01T12:00:00'

function mountCountdown(near?: ReturnType<typeof ref<boolean>>) {
  const Child = defineComponent({
    setup() {
      const left = useCountdown(() => STARTS)
      return () => h('span', String(left.value.seconds))
    },
  })
  const Parent = defineComponent({
    setup() {
      if (near) provideSectionState({ near: near as Ref<boolean> })
      return () => h(Child)
    },
  })
  return mount(Parent)
}

describe('useCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2029-12-31T12:00:00'))
  })
  afterEach(() => vi.useRealTimers())

  it('fuera de una sección corre cada segundo y limpia al desmontar', async () => {
    const set = vi.spyOn(globalThis, 'setInterval')
    const clear = vi.spyOn(globalThis, 'clearInterval')
    const w = mountCountdown()
    expect(set).toHaveBeenCalledTimes(1)
    const id = set.mock.results[0].value
    w.unmount()
    expect(clear).toHaveBeenCalledWith(id)
  })

  it('lejos de la pantalla no hay intervalo; al acercarse se pone al día y sigue', async () => {
    const near = ref(false)
    const w = mountCountdown(near)
    expect(vi.getTimerCount()).toBe(0)
    near.value = true
    await nextTick()
    expect(vi.getTimerCount()).toBe(1)
    near.value = false
    await nextTick()
    expect(vi.getTimerCount()).toBe(0)
    w.unmount()
  })

  it('con la sección cerca desde el inicio corre', () => {
    const w = mountCountdown(ref(true))
    expect(vi.getTimerCount()).toBe(1)
    w.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
