import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import SaveTheDateCard from '../SaveTheDateCard.vue'

function render(section: Record<string, unknown>) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(
            () =>
              ({
                type: 'xv',
                title: 'XV',
                celebrant: { full_name: 'Annie', short_name: 'Annie' },
                venue: { display_name: 'Salón', name: 'Salón', address: 'Calle 1' },
                locations: [],
                timezone: 'America/Mexico_City',
                starts_at: '2099-01-30T16:30:00-06:00',
              }) as unknown as EventConfig,
          ),
          resolveAsset: computed(() => (path?: string | null) => path ?? null),
        })
        return () => h(SaveTheDateCard, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('fecha tarjeta-cuenta: cuenta regresiva opcional', () => {
  it('por omisión y con countdown true se muestra', () => {
    expect(render({}).find('.sc__count').exists()).toBe(true)
    expect(render({ countdown: true }).find('.sc__count').exists()).toBe(true)
  })

  it('con countdown false no se pinta, pero la fecha y el botón sí', () => {
    const w = render({ countdown: false })
    expect(w.find('.sc__count').exists()).toBe(false)
    expect(w.find('.sc__day').exists()).toBe(true)
    expect(w.find('a.sc__button').exists()).toBe(true)
  })
})
