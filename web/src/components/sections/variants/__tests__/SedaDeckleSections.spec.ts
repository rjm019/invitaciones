import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick } from 'vue'
import { sectionVariants, skinVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import { loadTheme } from '@/themes'
import type { EventConfig, ResolvedSection } from '@/types/event'
import ClosingRibbon from '../ClosingRibbon.vue'
import GiftsJewelBox from '../GiftsJewelBox.vue'
import ItineraryThread from '../ItineraryThread.vue'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')
const skins = read('src/components/sections/variants/skins.css')
const options = read('src/effects/options.css')

const EVENT = {
  type: 'xv',
  title: 'XV de Annie',
  starts_at: '2099-01-30T16:30:00-06:00',
  timezone: 'America/Mexico_City',
  celebrant: { short_name: 'Annie', full_name: 'Annie Sofía' },
  venue: { name: 'Centala' },
  itinerary: [
    { time: '16:30', label: 'Recepción' },
    { time: '17:00', label: 'Banquete' },
    { time: '18:15', label: 'Protocolo' },
    { time: '19:00', label: '¡Que inicie la fiesta!' },
  ],
  media: { portrait: '/retrato.webp' },
  gifts: {
    stores: [{ name: 'Liverpool', store: 'liverpool', note: 'Mesa de regalos', url: 'https://example.com/mesa', event_number: '51234' }],
    envelope: { title: 'Datos bancarios', text: '', bank: 'Banco de ejemplo', account: '000000000000000000', holder: 'Nombre Apellido', box: false, hidden: false, private: true },
  },
}

function render(component: unknown, section: Record<string, unknown>, event: Record<string, unknown> = {}) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => ({ ...EVENT, ...event }) as unknown as EventConfig),
          resolveAsset: computed(() => (path?: string | null) => path ?? null),
        })
        return () => h(component as never, { section: { id: 's1', decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
    { attachTo: document.body },
  )
}

function reduceMotion(on: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: on && query.includes('reduce'),
    addEventListener() {},
    removeEventListener() {},
  }))
}

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('diseños de la etapa 4, registrados', () => {
  it('joyero, listón e hilo son variantes y las pieles deckle están registradas', () => {
    expect(sectionVariants.gifts.joyero).toBeTypeOf('function')
    expect(sectionVariants.closing.liston).toBeTypeOf('function')
    expect(sectionVariants.itinerary.hilo).toBeTypeOf('function')
    for (const type of ['no-kids', 'countdown', 'hotels', 'dedications']) {
      expect(skinVariants[type], type).toContain('deckle')
    }
  })

  it('seda los pide por defecto y los que dibujan su fondo van sin panel', async () => {
    const sections = (await loadTheme('seda'))!.sections
    expect(sections.gifts).toMatchObject({ variant: 'joyero', panel: false })
    expect(sections.closing).toMatchObject({ variant: 'liston', panel: false })
    expect(sections.itinerary).toMatchObject({ variant: 'hilo' })
    expect(sections.itinerary.panel).toBeUndefined()
    for (const key of ['no-kids', 'countdown', 'hotels', 'dedications']) {
      expect(sections[key].variant, key).toBe('deckle')
    }
  })

  it('las pieles tienen su regla, la ramita y el hospedaje entra en la barba', () => {
    for (const cls of ['section--no-kids--deckle', 'section--countdown--deckle', 'section--hotels--deckle', 'section--dedications--deckle', 'section--itinerary--hilo']) {
      expect(skins, cls).toContain(cls)
    }
    expect(skins).toContain(".invitation[data-card='deckle'] .section.section--weather")
    expect(skins).toContain(".invitation[data-card='deckle'] .section.section--spotify")
    expect(skins).toContain('gypsophila.svg')
    expect(options).toContain('.invitation .section--hotels--deckle .hotels__card')
  })
})

describe('regalos joyero', () => {
  it('título, texto y botón; el joyero dibujado tiene sus dos capas y se abre al entrar a la vista (is-open)', async () => {
    reduceMotion(false)
    const w = render(GiftsJewelBox, { title: 'Tu presencia es mi mejor regalo', text: 'Un detalle' })
    expect(w.find('[data-text="title"]').text()).toBe('Tu presencia es mi mejor regalo')
    expect(w.find('[data-text="text"]').text()).toBe('Un detalle')
    expect(w.find('[data-text="button"]').text()).toBe('Datos bancarios')
    expect(w.find('.gj__layer--shut').exists()).toBe(true)
    expect(w.find('.gj__layer--ajar').exists()).toBe(true)
    expect(w.find('.gj__scene').attributes('aria-hidden')).toBe('true')
    expect(w.find('.gj').classes()).not.toContain('is-open')
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(private cb: (e: { isIntersecting: boolean }[]) => void) {}
        observe() {
          this.cb([{ isIntersecting: true }])
        }
        disconnect() {}
      },
    )
    const seen = render(GiftsJewelBox, {})
    await nextTick()
    expect(seen.find('.gj').classes()).toContain('is-open')
  })

  it('con las dos fotos de las ranuras usa imágenes en lugar del dibujo', () => {
    const w = render(GiftsJewelBox, { decor: { jewel_closed: '/c.webp', jewel_open: '/a.webp' } })
    const imgs = w.findAll('img.gj__layer')
    expect(imgs.map((i) => i.attributes('src'))).toEqual(['/c.webp', '/a.webp'])
    expect(w.find('.gj__box').exists()).toBe(false)
  })

  it('cada tienda y la transferencia son tarjetas deckle que giran al tocarlas', async () => {
    const w = render(GiftsJewelBox, {})
    const cards = w.findAll('.gj__card')
    expect(cards).toHaveLength(2)
    expect(w.findAll('.gj__face.paper-deckle')).toHaveLength(4)
    await cards[0].find('.gj__toggle').trigger('click')
    expect(cards[0].classes()).toContain('is-open')
    expect(cards[0].find('.gj__number').text()).toBe('51234')
    expect(cards[0].find('.gj__face--front').attributes('inert')).toBeDefined()
    await cards[0].find('.gj__hide').trigger('click')
    expect(cards[0].classes()).not.toContain('is-open')
  })

  it('el botón «Datos bancarios» voltea la tarjeta de la transferencia', async () => {
    const w = render(GiftsJewelBox, {})
    await w.find('.gj__button').trigger('click')
    const transfer = w.findAll('.gj__card')[1]
    expect(transfer.classes()).toContain('is-open')
    expect(transfer.find('.gj__number--account').text()).toBe('0000 0000 0000 0000 00')
  })

  it('por el enlace general no hay datos bancarios: ni botón, ni dorso, y avisa', () => {
    const w = render(
      GiftsJewelBox,
      {},
      { gifts: { stores: [], envelope: { title: 'Datos bancarios', text: '', bank: '', account: '', holder: '', box: false, hidden: true, private: true } } },
    )
    expect(w.find('.gj__button').exists()).toBe(false)
    expect(w.find('.gj__face--back').exists()).toBe(false)
    expect(w.text()).toContain('invitación personal')
    expect(w.text()).not.toContain('0000')
  })

  it('con menos movimiento el joyero ya está abierto por CSS y no hay giro', () => {
    const css = read('src/components/sections/variants/GiftsJewelBox.vue')
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(reduced).toContain('.gj__layer--ajar')
    expect(reduced).toContain('transform: none')
  })
})

describe('cierre liston', () => {
  it('foto de la sección, título, subtítulo y listón con moño sólido', () => {
    reduceMotion(false)
    const w = render(ClosingRibbon, { title: 'Gracias por ser parte de este momento', text: 'Nos vemos pronto', image: '/cierre.webp' })
    expect(w.find('img.cr__photo').attributes('src')).toBe('/cierre.webp')
    expect(w.find('[data-text="title"]').text()).toBe('Gracias por ser parte de este momento')
    expect(w.find('[data-text="text"]').text()).toBe('Nos vemos pronto')
    expect(w.find('.cr__ribbon').attributes('aria-hidden')).toBe('true')
    expect(w.find('.cr__bow').exists()).toBe(true)
  })

  it('sin foto propia usa la principal de la invitación; sin ninguna, solo el velo', () => {
    expect(render(ClosingRibbon, { title: 'x' }).find('img.cr__photo').attributes('src')).toBe('/retrato.webp')
    const none = render(ClosingRibbon, { title: 'x' }, { media: { portrait: null } })
    expect(none.find('img.cr__photo').exists()).toBe(false)
    expect(none.find('.cr__veil').exists()).toBe(true)
  })

  it('con menos movimiento el listón ya bajó y el moño está atado', () => {
    reduceMotion(true)
    const w = render(ClosingRibbon, { title: 'x' })
    expect(w.find('.cr').classes()).toContain('is-down')
    expect(w.find('.cr__bow').classes()).toContain('is-tied')
  })
})

describe('itinerario hilo', () => {
  it('cada momento con su hora en 12 horas y su actividad', () => {
    const w = render(ItineraryThread, { title: 'Programa' })
    expect(w.find('[data-text="title"]').text()).toBe('Programa')
    const rows = w.findAll('.ith__row')
    expect(rows).toHaveLength(4)
    expect(rows[0].find('[data-text="time"]').text().toLowerCase().replace(/\./g, '')).toContain('4:30')
    expect(rows[3].find('[data-text="activity"]').text()).toBe('¡Que inicie la fiesta!')
    expect(rows[0].find('.ith__dot').attributes('aria-hidden')).toBe('true')
  })
})
