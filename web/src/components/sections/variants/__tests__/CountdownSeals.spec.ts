import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import CountdownSeals from '../CountdownSeals.vue'

const EVENT = {
  starts_at: '2099-03-03T15:00:00-06:00',
  celebrant: { short_name: 'Valentina' },
}

function render(section: Record<string, unknown> = {}, files: Record<string, string> = {}) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => EVENT as unknown as EventConfig),
          resolveAsset: computed(() => (name?: string | null) => files[name ?? ''] ?? null),
        })
        return () =>
          h(CountdownSeals, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('cuenta regresiva en lacres', () => {
  it('es una variante de la cuenta regresiva', () => {
    expect(sectionVariants.countdown!.lacres).toBeTypeOf('function')
  })

  it('cuatro lacres de oro con su número y su unidad', () => {
    const w = render({ title: 'Falta poco' })
    expect(w.find('[data-text="title"]').text()).toBe('Falta poco')
    expect(w.findAll('.cs__wax .seal--gold')).toHaveLength(4)
    expect(w.findAll('[data-text="digits"]')).toHaveLength(4)
    expect(w.findAll('[data-text="units"]').map((u) => u.text())).toEqual([
      'Días',
      'Horas',
      'Minutos',
      'Segundos',
    ])
  })

  it('al cambiar el segundo no se vuelve a crear el lacre', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2099-03-01T10:00:00-06:00'))
    const w = render()
    const seal = w.find('.cs__wax svg').element
    const before = w.findAll('.cs__num')[3]!.text()
    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(w.findAll('.cs__num')[3]!.text()).not.toBe(before)
    expect(w.find('.cs__wax svg').element).toBe(seal)
    w.unmount()
    vi.useRealTimers()
  })

  it('con la ranura del lacre, los cuatro son la foto y el número va encima', () => {
    const w = render({ decor: { seal: '/a/liso.webp' } })
    expect(w.findAll('.cs__wax img.seal--photo')).toHaveLength(4)
    expect(w.find('.cs__wax svg').exists()).toBe(false)
    expect(w.findAll('[data-text="digits"]')).toHaveLength(4)
  })
})
