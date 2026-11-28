import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import BlessingVellum from '../BlessingVellum.vue'
import GalleryDeck from '../GalleryDeck.vue'
import ItinerarySeal from '../ItinerarySeal.vue'

function render(component: unknown, section: Record<string, unknown>) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(
            () =>
              ({
                celebrant: { short_name: 'Annie' },
                family: [],
                locations: [],
                media: {},
                itinerary: [{ time: '16:30', label: 'Recepción' }],
                timezone: 'America/Mexico_City',
                starts_at: '2027-01-30T16:30:00-06:00',
              }) as unknown as EventConfig,
          ),
          resolveAsset: computed(() => (path?: string | null) => path ?? null),
        })
        return () => h(component as never, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('todo derecho y sello propio', () => {
  it('el mazo multiplica su giro por --tilt-scale', () => {
    const photos = [{ photo: '/a.webp' }, { photo: '/b.webp' }]
    const w = render(GalleryDeck, { photos })
    const style = w.find('.gd__card').attributes('style') ?? ''
    expect(style).toContain('var(--tilt-scale, 1)')
  })

  it('la bendición pone la imagen del sello si viene decor.seal', () => {
    const w = render(BlessingVellum, { text: 'x', decor: { seal: '/lacre.webp' } })
    expect(w.find('img.bv__seal-img').attributes('src')).toBe('/lacre.webp')
  })

  it('el itinerario sello baja la foto del lacre si viene decor.seal', () => {
    const w = render(ItinerarySeal, { decor: { seal: '/lacre.webp' } })
    expect(w.find('img.isl__seal-img').attributes('src')).toBe('/lacre.webp')
    expect(w.find('.isl__seal .seal').exists()).toBe(false)
  })

  it('el itinerario sello sin foto conserva el lacre dibujado', () => {
    const w = render(ItinerarySeal, {})
    expect(w.find('img.isl__seal-img').exists()).toBe(false)
  })

  it('sin imagen de sello usa el lacre dibujado', () => {
    const w = render(BlessingVellum, { text: 'x' })
    expect(w.find('img.bv__seal-img').exists()).toBe(false)
    expect(w.find('.bv__seal').exists()).toBe(true)
  })
})
