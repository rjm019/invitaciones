import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import BlessingCrown from '../BlessingCrown.vue'

const EVENT = {
  subtitle: 'Mis XV años',
  celebrant: { short_name: 'Valentina', full_name: 'Valentina Ejemplo' },
  family: [
    { role: 'Mis papás', names: ['Nombre Uno', 'Nombre Dos'] },
    { role: 'Mis padrinos', names: ['Nombre Tres'] },
  ],
}

function render(section: Record<string, unknown> = {}) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => EVENT as unknown as EventConfig),
          resolveAsset: computed(() => (path?: string | null) => (path ? `/a/${path}` : null)),
        })
        return () => h(BlessingCrown, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('bendición coronada', () => {
  it('es una variante de la bendición y la de antes ya no existe', () => {
    expect(sectionVariants.blessing!.corona).toBeTypeOf('function')
    expect(sectionVariants.blessing!.lazo).toBeUndefined()
  })

  it('tiara arriba, tarjeta con filetes, estrellas, texto, grupos y estrellas al pie', () => {
    const w = render({ text: 'Te invito a celebrar' })
    expect(w.find('.bcr__tiara img').attributes('src')).toBe('/a/tiara-oro.webp')
    expect(w.findAll('.bcr__frame')).toHaveLength(2)
    expect(w.findAll('.bcr__star')).toHaveLength(4)
    expect(w.find('[data-text="signature"]').text()).toBe('Valentina')
    expect(w.find('[data-text="subtitle"]').text()).toBe('Mis XV años')
    expect(w.find('[data-text="text"]').text()).toBe('Te invito a celebrar')
    expect(w.findAll('.bcr__group')).toHaveLength(2)
    expect(w.findAll('.bcr__spark')).toHaveLength(4)
    expect(w.find('.bcr__seal').exists()).toBe(false)
  })

  it('con título, va arriba en lugar del nombre', () => {
    const w = render({ title: 'Con mucha alegría' })
    expect(w.find('.bcr__heading').attributes('data-text')).toBe('title')
    expect(w.find('.bcr__heading').text()).toBe('Con mucha alegría')
  })

  it('con las ranuras, lacre al pie y estrellas en foto; la tiara se puede quitar', () => {
    const w = render({ decor: { crown: null, seal: '/a/lacre.webp', star: '/a/e4.webp' } })
    expect(w.find('.bcr__crown').exists()).toBe(false)
    expect(w.find('.bcr__seal img').attributes('src')).toBe('/a/lacre.webp')
    expect(w.find('.bcr__star').attributes('src')).toBe('/a/e4.webp')
  })

  it('el destello solo se pinta si la sección lo pide', () => {
    expect(render().find('.fx-glint').exists()).toBe(false)
    const w = render({ effects: ['metal-glint', 'crown-drop'], decor: { seal: '/a/lacre.webp' } })
    expect(w.findAll('.fx-glint')).toHaveLength(2)
    expect(w.find('.fx-glint').attributes('style')).toContain('/a/tiara-oro.webp')
    expect(w.find('.bcr__tiara').classes()).toContain('fx-reveal-target')
  })
})
