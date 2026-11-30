import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import { ENGRAVED_ICONS } from '@/services/engravedIconService'
import starUrl from '@/themes/_shared/assets/estrella.svg?url'
import type { EventConfig, ResolvedSection } from '@/types/event'
import ItineraryConstellation from '../ItineraryConstellation.vue'

const EVENT = {
  starts_at: '2099-03-03T15:00:00-06:00',
  timezone: 'America/Mexico_City',
  itinerary: [
    { time: '13:00', label: 'Misa', icon: 'church' },
    { time: '16:30', label: 'Recepción' },
    { time: '23:00', label: 'Tornaboda' },
  ],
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
          h(ItineraryConstellation, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('itinerario en constelación', () => {
  it('es una variante del itinerario', () => {
    expect(sectionVariants.itinerary!.constelacion).toBeTypeOf('function')
  })

  it('una estrella y un dibujo por momento, alternando lados, y una estrella al final', () => {
    const w = render()
    const stops = w.findAll('.ic__stop')
    expect(stops).toHaveLength(3)
    expect(w.findAll('.ic__star')).toHaveLength(3)
    expect(w.findAll('.ic__drawing')).toHaveLength(3)
    expect(stops[0]!.classes()).toContain('is-left')
    expect(stops[1]!.classes()).toContain('is-right')
    expect(w.find('[data-text="time"]').text()).toBe('1:00 pm')
    expect(w.find('[data-text="activity"]').text()).toBe('Misa')
    expect(w.find('[data-text="title"]').text()).toBe('Itinerario')
    expect(w.find('.ic__end img').attributes('src')).toBe(starUrl)
    expect(w.html()).not.toMatch(/luna|ic__moon/)
  })

  it('sin el efecto de llenado todo está encendido', () => {
    const w = render()
    expect(w.findAll('.ic__stop.is-on')).toHaveLength(3)
    expect(w.find('.ic__end').classes()).toContain('is-on')
    expect(w.find('.ic__thread-fill').attributes('style')).toContain('scaleY(1)')
  })

  it('con las ranuras, estrellas en foto alternadas y giradas, y la tiara al final', () => {
    const w = render({ decor: { star: '/a/e4.webp', star_five: '/a/e5.webp', crown: '/a/tiara.webp' } })
    const stars = w.findAll('.ic__star')
    expect(stars.map((s) => s.attributes('src'))).toEqual(['/a/e5.webp', '/a/e4.webp', '/a/e5.webp'])
    expect(stars[0]!.attributes('style')).toContain('rotate')
    expect(w.find('.ic__end--crown img').attributes('src')).toBe('/a/tiara.webp')
    expect(w.find('.fx-glint').exists()).toBe(false)
  })

  it('sin tiara remata una estrella; las chispas salen de cada nodo', () => {
    const w = render({ decor: { crown: null } })
    expect(w.find('.ic__end--crown').exists()).toBe(false)
    expect(w.find('.ic__end img').exists()).toBe(true)
    expect(w.findAll('[data-fx-pop]')).toHaveLength(3)
  })

  it('ningún momento se dibuja con una luna', () => {
    // «Tornaboda» elegiría la luna: en la constelación lleva la bola disco.
    const drawing = render().findAll('.ic__drawing')[2]!.element.innerHTML
    const expected = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    expected.innerHTML = ENGRAVED_ICONS.bola_disco
    expect(drawing).toBe(expected.innerHTML)
  })
})
