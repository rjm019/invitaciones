import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import DressCodeClipped from '../DressCodeClipped.vue'

const EVENT = {
  dress_code: { colors: ['#5a0f1b', '#b8924a'] },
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
          h(DressCodeClipped, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('vestimenta con nota prendida', () => {
  const files = { 'tiara-oro.webp': '/a/tiara.webp', 'clip.svg': '/a/clip.svg', 'foto.webp': '/m/foto.webp' }

  it('es una variante de la vestimenta', () => {
    expect(sectionVariants['dress-code']!['nota-clip']).toBeTypeOf('function')
  })

  it('la nota con clip, la tiara, las columnas y los colores', () => {
    const w = render(
      {
        subtitle: 'Formal',
        text: 'Ven de gala',
        women_list: ['Vestido largo'],
        men_list: ['Traje'],
        restrictions: ['Evita el rojo'],
        icons: true,
      },
      files,
    )
    expect(w.find('.dcl__note [data-text="title"]').text()).toBe('Código de vestimenta')
    expect(w.find('.dcl__note [data-text="subtitle"]').text()).toBe('Formal')
    expect(w.find('.dcl__clip').attributes('src')).toBe('/a/clip.svg')
    expect(w.find('.dcl__jewel img').attributes('src')).toBe('/a/tiara.webp')
    expect(w.find('.dcl__window').classes()).toContain('dcl__window--velvet')
    expect(w.findAll('.dcl__role').map((r) => r.text())).toEqual(['Damas', 'Caballeros'])
    expect(w.findAll('.dcl__icon')).toHaveLength(2)
    expect(w.find('.dcl__label').text()).toBe('Evita el rojo')
    expect(w.findAll('.dcl__color')).toHaveLength(2)
    expect(w.find('.dcl__button').exists()).toBe(false)
  })

  it('la foto de la sección gana a la tiara; con enlace hay botón', () => {
    const w = render(
      { references: [{ photo: 'foto.webp', caption: 'Idea' }], link: 'https://ejemplo.mx' },
      files,
    )
    expect(w.find('.dcl__photo').attributes('src')).toBe('/m/foto.webp')
    expect(w.find('.dcl__jewel').exists()).toBe(false)
    expect(w.find('.dcl__label').text()).toBe('Colores sugeridos')
    expect(w.find('.dcl__button').text()).toBe('Ver detalles')
  })

  it('quitar los adornos no deja polaroid ni clip', () => {
    const w = render({ decor: { jewel: null, clip: null } }, files)
    expect(w.find('.dcl__polaroid').exists()).toBe(false)
    expect(w.find('.dcl__clip').exists()).toBe(false)
  })
})
