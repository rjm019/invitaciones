import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import PhotoGilded from '../PhotoGilded.vue'

const EVENT = {
  celebrant: { short_name: 'Valentina' },
  media: { portrait: '/m/retrato.webp' },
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
          h(PhotoGilded, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('foto en marco dorado', () => {
  const files = { 'estrella-oro.webp': '/a/e4.webp', 'estrella5-oro.webp': '/a/e5.webp' }

  it('es una variante de la foto', () => {
    expect(sectionVariants['photo-arch']!['marco-oro']).toBeTypeOf('function')
  })

  it('la foto del evento en el arco, tres estrellas y la leyenda', () => {
    const w = render({ title: 'B', text: 'Mis XV' }, files)
    expect(w.find('.pg__photo').attributes('src')).toBe('/m/retrato.webp')
    expect(w.find('.pg__photo').attributes('alt')).toBe('Foto de Valentina')
    expect(w.findAll('.pg__star img').map((i) => i.attributes('src'))).toEqual(['/a/e5.webp', '/a/e4.webp', '/a/e4.webp'])
    expect(w.find('.pg__window').classes()).toContain('fx-photo')
    expect(w.find('.fx-glint').exists()).toBe(false)
    expect(w.find('[data-text="text"]').text()).toBe('Mis XV')
    expect(w.find('[data-text="title"]').text()).toBe('B')
  })

  it('con `destello`, el reflejo va sobre cada estrella', () => {
    expect(render({ effects: ['metal-glint'] }, files).findAll('.fx-glint')).toHaveLength(3)
  })

  it('la foto de la sección gana y las estrellas se pueden quitar', () => {
    const w = render({ image: '/m/otra.webp', decor: { star: null, star_five: null } }, files)
    expect(w.find('.pg__photo').attributes('src')).toBe('/m/otra.webp')
    expect(w.find('.pg__stars').exists()).toBe(false)
    expect(w.find('[data-text="text"]').exists()).toBe(false)
  })
})
