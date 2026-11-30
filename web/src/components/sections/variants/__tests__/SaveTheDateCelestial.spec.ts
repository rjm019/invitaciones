import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import SaveTheDateCelestial from '../SaveTheDateCelestial.vue'

const EVENT = {
  title: 'XV de Valentina',
  starts_at: '2099-03-03T15:00:00-06:00',
  timezone: 'America/Mexico_City',
  celebrant: { full_name: 'Valentina Ejemplo' },
  venue: { name: 'Centala', city: 'Pachuca' },
}

function render(section: Record<string, unknown> = {}) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => EVENT as unknown as EventConfig),
          resolveAsset: computed(() => (path?: string | null) => path ?? null),
        })
        return () => h(SaveTheDateCelestial, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('fecha en sobre celeste', () => {
  it('es una variante de la fecha', () => {
    expect(sectionVariants['save-the-date']!['sobre-celeste']).toBeTypeOf('function')
  })

  it('sobre con la fecha, cielo que titila fuera del svg, cuenta y botón', () => {
    const w = render()
    expect(w.find('[data-text="title"]').text()).toBe('Reserva la fecha')
    expect(w.find('[data-text="date"]').text()).toBe('3 de marzo')
    expect(w.find('.sdc__year').text()).toBe('2099')
    expect(w.find('.sdc__when').text()).toContain('3:00 pm')
    expect(w.findAll('div.sdc__spark')).toHaveLength(9)
    expect(w.find('svg .sdc__spark').exists()).toBe(false)
    expect(w.findAll('.sdc__unit')).toHaveLength(3)
    expect(w.find('.sdc__button').attributes('href')).toContain('calendar.google.com')
    expect(w.find('.sdc__button').text()).toContain('Guardar la fecha')
  })

  it('cuenta,NO y hora,NO las quitan', () => {
    const w = render({ countdown: false, show_time: false })
    expect(w.find('.sdc__count').exists()).toBe(false)
    expect(w.find('.sdc__when').text()).not.toContain('pm')
  })

  it('con las ranuras, el sobre y el lacre son fotos y las estrellas también', () => {
    expect(render().find('.sdc__seal').exists()).toBe(false)
    const w = render({
      decor: { envelope_closed: '/a/sobre.webp', seal: '/a/lacre.webp', star: '/a/e4.webp' },
    })
    expect(w.find('.sdc__photo').attributes('src')).toBe('/a/sobre.webp')
    expect(w.find('.sdc__art').exists()).toBe(false)
    expect(w.find('.sdc__seal img').attributes('src')).toBe('/a/lacre.webp')
    expect(w.find('.sdc__spark img').attributes('src')).toBe('/a/e4.webp')
    expect(w.find('[data-text="date"]').text()).toBe('3 de marzo')
  })
})
