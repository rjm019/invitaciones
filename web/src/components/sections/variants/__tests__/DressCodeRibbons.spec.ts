import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { provideEvent } from '@/composables/useEvent'
import { ENGRAVED_ICONS } from '@/services/engravedIconService'
import type { EventConfig, ResolvedSection } from '@/types/event'
import DressCodeRibbons from '../DressCodeRibbons.vue'

const EVENT = { title: 'XV de prueba', dress_code: { colors: ['#E8B4BC', '#C98B9A'] } }
const SECTION = {
  title: 'Código de vestimenta',
  subtitle: 'Formal',
  women_list: ['Vestido largo'],
  men_list: ['Traje oscuro'],
}

function render(section: Record<string, unknown>) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => EVENT as unknown as EventConfig),
          resolveAsset: computed(() => (path?: string | null) => path ?? null),
        })
        return () =>
          h(DressCodeRibbons, { section: { decor: {}, effects: [], ...SECTION, ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

function reduceMotion(on: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: on && query.includes('reduce'),
    addEventListener() {},
    removeEventListener() {},
  }))
}

afterEach(() => vi.unstubAllGlobals())

/** El trazo de la primera pieza del dibujo (el DOM reescribe las etiquetas que se cierran solas). */
const firstPath = (drawing: string) => /d="([^"]+)"/.exec(drawing)?.[1]

describe('vestimenta cintas con accesorio especial', () => {
  it('sin accesorio no hay recuadro', () => {
    reduceMotion(false)
    expect(render({}).find('.da').exists()).toBe(false)
  })

  it('el recuadro con título, texto y sus dibujos de línea en orden, decorativos', () => {
    reduceMotion(false)
    const w = render({ accessory: { title: 'Toque vaquero', text: 'Trae un sombrero', drawings: ['sombrero', 'bota', 'nave'] } })
    expect(w.find('.da__title').text()).toBe('Toque vaquero')
    expect(w.find('.da__text').text()).toBe('Trae un sombrero')
    const icons = w.findAll('svg.da__icon')
    expect(icons.map((i) => i.find('path').attributes('d'))).toEqual([firstPath(ENGRAVED_ICONS.sombrero), firstPath(ENGRAVED_ICONS.bota)])
    expect(w.find('.da__art').attributes('aria-hidden')).toBe('true')
  })
})

describe('vestimenta cintas con iconos', () => {
  it('sin iconos se ve igual que siempre: ningún dibujo', () => {
    reduceMotion(false)
    const w = render({})
    expect(w.find('.dr__icon').exists()).toBe(false)
    expect(w.findAll('.dr__role').map((r) => r.text())).toEqual(['Damas', 'Caballeros'])
  })

  it('con iconos, el vestido arriba de DAMAS y el traje arriba de CABALLEROS, decorativos', () => {
    reduceMotion(false)
    const cols = render({ icons: true }).findAll('.dr__col')
    expect(cols).toHaveLength(2)
    const [women, men] = cols.map((c) => c.find('svg.dr__icon'))
    expect(women.attributes('aria-hidden')).toBe('true')
    expect(women.attributes('viewBox')).toBe('0 0 48 48')
    expect(women.find('path').attributes('d')).toBe(firstPath(ENGRAVED_ICONS.vestido))
    expect(men.find('path').attributes('d')).toBe(firstPath(ENGRAVED_ICONS.traje))
    // Entran escalonados con el mismo índice que los listones.
    expect(cols[1].attributes('style')).toContain('--i: 1')
  })

  it('si solo hay una lista, solo su dibujo', () => {
    reduceMotion(false)
    const w = render({ icons: true, women_list: [] })
    expect(w.findAll('.dr__icon')).toHaveLength(1)
    expect(w.find('.dr__icon path').attributes('d')).toBe(firstPath(ENGRAVED_ICONS.traje))
  })

  it('con menos movimiento los dibujos ya están en su lugar', () => {
    reduceMotion(true)
    expect(render({ icons: true }).find('.dr').classes()).toContain('is-hung')
  })
})
