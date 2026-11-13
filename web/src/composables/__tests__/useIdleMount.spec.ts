import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { useIdleMount } from '../useIdleMount'

describe('useIdleMount', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('requestIdleCallback', undefined)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  function probe(wanted: () => boolean) {
    let turn!: ReturnType<typeof useIdleMount>
    const w = mount(
      defineComponent({
        setup() {
          turn = useIdleMount(wanted)
          return () => h('i')
        },
      }),
    )
    return { w, turn }
  }

  it('no entra a la cola hasta que se quiera y luego toma su turno', async () => {
    const want = ref(false)
    const { turn } = probe(() => want.value)
    await vi.advanceTimersByTimeAsync(500)
    expect(turn.value).toBe(false)
    want.value = true
    await nextTick()
    await vi.advanceTimersByTimeAsync(100)
    expect(turn.value).toBe(true)
  })

  it('los turnos de dos secciones van uno tras otro', async () => {
    const a = probe(() => true)
    const b = probe(() => true)
    await vi.advanceTimersByTimeAsync(61)
    expect(a.turn.value).toBe(true)
    expect(b.turn.value).toBe(false)
    await vi.advanceTimersByTimeAsync(61)
    expect(b.turn.value).toBe(true)
  })

  it('desmontada antes de su turno, sale de la cola', async () => {
    const { w, turn } = probe(() => true)
    w.unmount()
    await vi.advanceTimersByTimeAsync(500)
    expect(turn.value).toBe(false)
  })
})
