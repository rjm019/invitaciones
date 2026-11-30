import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import ClosingIvoryEnvelope from '../ClosingIvoryEnvelope.vue'

function render(section: Record<string, unknown> = {}, celebrant = 'Valentina Ejemplo') {
  const event = {
    title: 'XV de Valentina',
    starts_at: '2099-03-03T15:00:00-06:00',
    timezone: 'America/Mexico_City',
    celebrant: { full_name: celebrant, short_name: celebrant },
  }
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => event as unknown as EventConfig),
          resolveAsset: computed(() => (name?: string | null) =>
            name === 'tiara-oro.webp' ? '/a/tiara.webp' : name === 'camino.webp' ? '/m/camino.webp' : null,
          ),
        })
        return () =>
          h(ClosingIvoryEnvelope, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('cierre en sobre marfil', () => {
  it('es una variante del cierre', () => {
    expect(sectionVariants.closing!['sobre-marfil']).toBeTypeOf('function')
  })

  it('tiara, título sobre la solapa, lacre de oro y al pie texto, firma y fecha', () => {
    const w = render({ title: 'Te espero con ilusión', text: 'Con cariño' })
    expect(w.find('.cie__crown img').attributes('src')).toBe('/a/tiara.webp')
    expect(w.find('.cie__top [data-text="title"]').text()).toBe('Te espero con ilusión')
    expect(w.find('.cie__seal .seal--gold').exists()).toBe(true)
    expect(w.find('.cie__foot [data-text="text"]').text()).toBe('Con cariño')
    expect(w.find('.cie__foot [data-text="signature"]').text()).toBe('Valentina Ejemplo')
    expect(w.find('.cie__date').text()).toContain('marzo')
    expect(w.findAll('.cie__spark')).toHaveLength(6)
  })

  it('con dos nombres lleva el "&"; sin título, texto ni tiara no deja huecos', () => {
    const w = render({ decor: { crown: null } }, 'Alexa y Carlos')
    expect(w.find('.cie__amp').text()).toBe('&')
    expect(w.find('[data-text="title"]').exists()).toBe(false)
    expect(w.find('[data-text="text"]').exists()).toBe(false)
    expect(w.find('.cie__crown').exists()).toBe(false)
  })

  it('con foto, va grande y lazy arriba, coronada por la tiara', () => {
    const w = render({ image: 'camino.webp' })
    expect(w.find('.cie__shot').attributes('src')).toBe('/m/camino.webp')
    expect(w.find('.cie__shot').attributes('loading')).toBe('lazy')
    expect(w.find('.cie__view.fx-photo .cie__shot').exists()).toBe(true)
    expect(w.find('.cie__crown--arch img').attributes('src')).toBe('/a/tiara.webp')
    expect(render().find('.cie__portrait').exists()).toBe(false)
  })

  it('con los efectos: destello, lacre estampado, tiara que baja y brillo en el nombre', () => {
    const w = render({
      effects: ['metal-glint', 'seal-stamp', 'crown-drop', 'gold-leaf'],
      decor: { seal: '/a/lacre.webp' },
    })
    expect(w.findAll('.fx-glint')).toHaveLength(2)
    expect(w.find('.cie__seal').classes()).toContain('cie__seal--stamp')
    expect(w.find('.cie__tiara').classes()).toContain('fx-reveal-target')
    expect(w.find('.cie__tiara').classes()).not.toContain('cie__tiara--plain')
    expect(w.find('.cie__names .fxt--gold-leaf').exists()).toBe(true)
  })

  it('con las ranuras, sobre, lacre y estrellas en foto', () => {
    const w = render({
      decor: { envelope_closed: '/a/marfil.webp', seal: '/a/lacre.webp', star: '/a/e4.webp' },
    })
    expect(w.find('.cie__envelope').attributes('style')).toContain('/a/marfil.webp')
    expect(w.find('.cie__art').exists()).toBe(false)
    expect(w.find('.cie__seal img').attributes('src')).toBe('/a/lacre.webp')
    expect(w.find('.cie__spark img').attributes('src')).toBe('/a/e4.webp')
  })
})
