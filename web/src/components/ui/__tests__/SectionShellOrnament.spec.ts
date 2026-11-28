import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import SectionShell from '../SectionShell.vue'

function render(section: Record<string, unknown>) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => ({ slug: 'x', media: {} }) as unknown as EventConfig),
          resolveAsset: computed(() => (path?: string | null) => path ?? null),
        })
        return () =>
          h(SectionShell, {
            section: { id: 's', key: 's', type: 'text', effects: [], decor: {}, panel: false, ...section } as unknown as ResolvedSection,
          })
      },
    }),
  )
}

describe('SectionShell: adorno sobre la orilla de arriba', () => {
  it('sin top_ornament no hay tira ni clase', () => {
    const w = render({})
    expect(w.find('.section__ornament').exists()).toBe(false)
    expect(w.find('section').classes()).not.toContain('section--ornamented')
  })

  it('con top_ornament pinta la tira con su URL, sin recibir toques', () => {
    const w = render({ top_ornament: '/media/x/peonias.webp' })
    const strip = w.find('.section__ornament')
    expect(strip.exists()).toBe(true)
    expect(strip.attributes('style')).toContain('--ornament-src: url("/media/x/peonias.webp")')
    expect(strip.attributes('aria-hidden')).toBe('true')
    expect(w.find('section').classes()).toContain('section--ornamented')
  })

  it('en una difuminada con fondo queda fuera de la hoja enmascarada', () => {
    const w = render({
      top_ornament: '/o.webp',
      effects: ['blend'],
      background: { color: 'paper' },
    })
    expect(w.find('.section__sheet .section__ornament').exists()).toBe(false)
    expect(w.find('section > .section__ornament').exists()).toBe(true)
  })
})
