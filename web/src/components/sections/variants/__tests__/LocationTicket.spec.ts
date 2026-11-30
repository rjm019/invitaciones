import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import LocationTicket from '../LocationTicket.vue'

const EVENT = {
  title: 'XV de Valentina',
  starts_at: '2099-03-03T15:00:00-06:00',
  timezone: 'America/Mexico_City',
  venue: {
    name: 'Centala',
    display_name: 'Salón Centala',
    address: 'Blvd. Uno 100',
    city: 'Pachuca',
    maps_url: 'https://maps.example/centala',
    photo: null,
  },
  locations: [],
}
const PLACES = [
  { label: 'Misa', name: 'Parroquia', time: '13:00', address: 'Calle 1', maps_url: 'https://maps.example/a', photo: null, kind: 'religious', starts_at: '2099-03-03T13:00:00-06:00' },
  { label: 'Recepción', name: 'Centala', time: '16:30', address: 'Calle 2', maps_url: 'https://maps.example/b', photo: '/salon.webp' },
]

function render(section: Record<string, unknown> = {}, files: Record<string, string> = {}) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => EVENT as unknown as EventConfig),
          resolveAsset: computed(() => (name?: string | null) => files[name ?? ''] ?? null),
        })
        return () => h(LocationTicket, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('ubicación en boletos', () => {
  it('es una variante de la ubicación', () => {
    expect(sectionVariants.location!.boleto).toBeTypeOf('function')
  })

  it('sin lugares, un boleto del salón con día, mes, hora y año', () => {
    const w = render()
    expect(w.findAll('.lt__card')).toHaveLength(1)
    expect(w.find('.lt__card').classes()).toContain('paper-card')
    expect(w.find('[data-text="place"]').text()).toBe('Salón Centala')
    expect(w.find('.lt__day').text()).toBe('3')
    expect(w.find('.lt__month').text()).toBe('marzo')
    expect(w.find('.lt__cell--time').text()).toBe('3:00 pm')
    expect(w.find('.lt__year').text()).toBe('2099')
    expect(w.find('.lt__button').text()).toContain('Cómo llegar')
    expect(w.find('.lt__button--calendar').exists()).toBe(false)
  })

  it('un boleto por lugar, con etiqueta, dibujo sin foto y calendario', () => {
    const w = render({ places: PLACES, calendar: true })
    expect(w.findAll('.lt__ticket')).toHaveLength(2)
    expect(w.findAll('[data-text="label"]').map((l) => l.text())).toEqual(['Misa', 'Recepción'])
    expect(w.findAll('.lt__drawing')).toHaveLength(1)
    expect(w.findAll('.lt__img')).toHaveLength(1)
    // solo el lugar que trae `starts_at` tiene calendario
    expect(w.findAll('.lt__button--calendar')).toHaveLength(1)
  })

  it('el saxofón va solo en el último boleto y, sin archivo, no deja hueco', () => {
    const bare = render({ places: PLACES })
    expect(bare.find('.lt__sax').exists()).toBe(false)
    expect(bare.find('.lt__ticket--sax').exists()).toBe(false)
    const w = render({ places: PLACES }, { 'saxofon.webp': '/a/saxofon.webp' })
    expect(w.findAll('.lt__sax')).toHaveLength(1)
    expect(w.findAll('.lt__ticket')[1]!.classes()).toContain('lt__ticket--sax')
  })
})
