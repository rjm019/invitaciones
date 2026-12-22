import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import { loadTheme } from '@/themes'
import type { EventConfig, ResolvedSection } from '@/types/event'
import BlessingVellum from '../BlessingVellum.vue'
import DressCodeRibbons from '../DressCodeRibbons.vue'
import GalleryDeck from '../GalleryDeck.vue'
import LocationPocket from '../LocationPocket.vue'
import PhotoExpand from '../PhotoExpand.vue'
import SaveTheDateCard from '../SaveTheDateCard.vue'

const EVENT = {
  type: 'xv',
  title: 'XV de Annie',
  starts_at: '2099-01-30T16:30:00-06:00',
  timezone: 'America/Mexico_City',
  celebrant: { short_name: 'Annie', full_name: 'Annie Sofía' },
  venue: {
    name: 'Centala',
    display_name: 'Salón de Eventos Centala',
    city: 'Pachuca, Hgo.',
    address: 'Blvd. Colosio 100',
    maps_url: 'https://maps.example/centala',
    photo: '/salon.webp',
  },
  family: [
    { role: 'Mis papás', names: ['Laura Ríos', 'Pablo Ríos'] },
    { role: 'Mis padrinos', names: ['Sofía Mena', 'Andrés Mena'] },
  ],
  locations: [],
  media: { portrait: '/retrato.webp' },
}

function render(component: unknown, section: Record<string, unknown>, event: Record<string, unknown> = {}) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => ({ ...EVENT, ...event }) as unknown as EventConfig),
          resolveAsset: computed(() => (path?: string | null) => path ?? null),
        })
        return () => h(component as never, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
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

describe('diseños del tema seda, registrados', () => {
  it('cada uno es una variante de su sección', () => {
    expect(sectionVariants.blessing.vellum).toBeTypeOf('function')
    expect(sectionVariants['save-the-date']['tarjeta-cuenta']).toBeTypeOf('function')
    expect(sectionVariants.gallery.mazo).toBeTypeOf('function')
    expect(sectionVariants.location.bolsillo).toBeTypeOf('function')
    expect(sectionVariants['photo-arch'].expandir).toBeTypeOf('function')
    expect(sectionVariants['dress-code'].cintas).toBeTypeOf('function')
  })

  it('el tema seda los pide por defecto, sin panel (cada diseño dibuja su tarjeta)', async () => {
    const sections = (await loadTheme('seda'))!.sections
    expect(sections.blessing).toMatchObject({ variant: 'vellum', panel: false })
    expect(sections['save-the-date']).toMatchObject({ variant: 'tarjeta-cuenta', panel: false })
    expect(sections.gallery).toMatchObject({ variant: 'mazo', panel: false })
    expect(sections.location).toMatchObject({ variant: 'bolsillo', panel: false })
    expect(sections['photo-arch']).toMatchObject({ variant: 'expandir', panel: false })
    expect(sections['dress-code']).toMatchObject({ variant: 'cintas', panel: false })
  })
})

describe('bendición vellum', () => {
  it('la tarjeta trae rótulo, grupos, mensaje y firma, y la hoja con el lacre encima', () => {
    reduceMotion(false)
    const w = render(BlessingVellum, { subtitle: 'Con la bendición de Dios', text: 'Te invito a mis XV' })
    expect(w.find('.bv__card').classes()).toContain('paper-card')
    expect(w.find('[data-text="subtitle"]').text()).toBe('Con la bendición de Dios')
    expect(w.findAll('.bv__group')).toHaveLength(2)
    expect(w.findAll('.bv__group')[1].text()).toContain('Mis padrinos')
    expect(w.findAll('.bv__group')[1].text()).toContain('Andrés Mena')
    expect(w.find('[data-text="text"]').text()).toBe('Te invito a mis XV')
    expect(w.find('[data-text="signature"]').text()).toBe('Annie')
    expect(w.find('.bv__veil').attributes('aria-hidden')).toBe('true')
    expect(w.find('.bv__veil svg').exists()).toBe(true)
  })

  it('un grupo en memoria lleva la estrella y su clase; los demás no', () => {
    reduceMotion(false)
    const w = render(BlessingVellum, { text: 'x' }, { family: [{ role: 'Mis papás', names: ['A'] }, { role: 'Desde el cielo', names: ['B'], memorial: true }] })
    const groups = w.findAll('.bv__group')
    expect(groups[0].classes()).not.toContain('bv__group--memorial')
    expect(groups[0].find('.bv__star').exists()).toBe(false)
    expect(groups[1].classes()).toContain('bv__group--memorial')
    expect(groups[1].find('.bv__star').text()).toBe('✦')
  })

  it('al entrar a la vista la hoja se descubre (clase is-open)', async () => {
    const w = render(BlessingVellum, { text: 'x' })
    expect(w.find('.bv').classes()).not.toContain('is-open')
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
    const seen = render(BlessingVellum, { text: 'x' })
    await nextTick()
    expect(seen.find('.bv').classes()).toContain('is-open')
  })
})

describe('bendición vellum sin frase repetida', () => {
  it('si el rótulo y el mensaje dicen lo mismo, se pinta una sola vez', () => {
    const same = 'Con la bendición de Dios y el amor de mis padres'
    const w = render(BlessingVellum, { subtitle: same, text: `  ${same.toUpperCase()} ` })
    expect(w.find('[data-text="subtitle"]').text()).toBe(same)
    expect(w.find('[data-text="text"]').exists()).toBe(false)
    expect(w.find('.bv__rule').exists()).toBe(false)
  })
})

describe('vestimenta cintas', () => {
  const colors = { dress_code: { colors: ['#E8B4BC', '#C98B9A', '#E6CBA8'] } }
  const section = {
    title: 'Código de vestimenta',
    subtitle: 'Formal',
    text: 'Evita el rosa y sus tonalidades',
    restrictions: ['Colores reservados para ella'],
    women_list: ['Vestido largo'],
    men_list: ['Traje oscuro'],
    link: 'https://example.com/ideas',
  }

  it('tarjeta con columnas, rótulo, un listón por color, nota y botón', () => {
    reduceMotion(false)
    const w = render(DressCodeRibbons, section, colors)
    expect(w.find('.dr__card').classes()).toContain('paper-card')
    expect(w.findAll('.dr__role').map((r) => r.text())).toEqual(['Damas', 'Caballeros'])
    expect(w.find('.dr__label').text()).toBe('Colores reservados para ella')
    expect(w.findAll('.dr__ribbon')).toHaveLength(3)
    expect(w.findAll('.dr__ribbon')[2].attributes('style')).toContain('--i: 2')
    expect(w.find('.dr__note').text()).toContain('rosa')
    expect(w.find('a.dr__button').text()).toBe('Ver detalles')
  })

  it('sin enlace no hay botón; sin rótulo propio dice «Colores sugeridos»; sin colores, sin listones', () => {
    const w = render(DressCodeRibbons, { ...section, link: undefined, restrictions: undefined }, colors)
    expect(w.find('.dr__button').exists()).toBe(false)
    expect(w.find('.dr__label').text()).toBe('Colores sugeridos')
    const none = render(DressCodeRibbons, section, { dress_code: { colors: [] } })
    expect(none.find('.dr__ribbons').exists()).toBe(false)
  })

  it('con menos movimiento los listones ya cuelgan', () => {
    reduceMotion(true)
    expect(render(DressCodeRibbons, section, colors).find('.dr').classes()).toContain('is-hung')
  })
})

describe('fecha tarjeta-cuenta', () => {
  it('rótulo, XV en foil, DÍA · número · MES, año y hora, cuenta y botón del calendario', () => {
    const w = render(SaveTheDateCard, { title: 'Te espero el', button: 'Guardar la fecha' })
    expect(w.find('.sc__card').classes()).toContain('paper-card')
    expect(w.find('.sc__label').text()).toBe('Te espero el')
    expect(w.find('.sc__big').text()).toBe('XV')
    expect(w.find('.sc__day').text()).toBe('30')
    expect(w.findAll('.sc__side').map((s) => s.text().toLowerCase())).toEqual(['viernes', 'enero'])
    expect(w.find('.sc__year').text()).toContain('2099')
    expect(w.find('.sc__year').text()).toContain('4:30')
    expect(w.findAll('.sc__unit')).toHaveLength(3)
    expect(w.findAll('.sc__unit-label').map((u) => u.text())).toEqual(['días', 'h', 'min'])
    const button = w.find('a.sc__button')
    expect(button.text()).toContain('Guardar la fecha')
    expect(button.attributes('href')).toContain('calendar')
  })

  it('con hora NO, solo el año', () => {
    const w = render(SaveTheDateCard, { show_time: false })
    expect(w.find('.sc__year').text()).toBe('2099')
  })

  it('la palabra grande sale del subtítulo; sin él, XV solo en eventos de quince años', () => {
    expect(render(SaveTheDateCard, { subtitle: '50' }).find('.sc__big').text()).toBe('50')
    expect(render(SaveTheDateCard, {}, { type: 'boda' }).find('.sc__big').exists()).toBe(false)
    expect(render(SaveTheDateCard, {}).find('.sc__label').text()).toBe('Te espero el')
  })

  it('pasada la fecha no hay cuenta regresiva', () => {
    const w = render(SaveTheDateCard, {}, { starts_at: '2001-01-30T16:30:00-06:00' })
    expect(w.find('.sc__count').exists()).toBe(false)
  })
})

describe('galería mazo', () => {
  const photos = [
    { photo: '/a.webp', caption: 'Uno' },
    { photo: '/b.webp', caption: 'Dos' },
    { photo: '/c.webp', caption: 'Tres' },
  ]

  it('una pila de polaroids con el rótulo configurable; la de arriba es la primera', () => {
    const w = render(GalleryDeck, { photos, subtitle: 'Desliza para ver más fotos' })
    const cards = w.findAll('.gd__card')
    expect(cards).toHaveLength(3)
    expect(cards[0].attributes('aria-hidden')).toBe('false')
    expect(cards[1].attributes('aria-hidden')).toBe('true')
    const z = (i: number) => Number((cards[i].element as HTMLElement).style.zIndex)
    expect(z(0)).toBeGreaterThan(z(1))
    expect(w.find('.gd__hint').text()).toBe('Desliza para ver más fotos')
    expect(w.find('.gd__stack').attributes('aria-label')).toContain('Foto 1 de 3')
  })

  it('las flechas y el rótulo mandan la de arriba al fondo', async () => {
    const w = render(GalleryDeck, { photos })
    await w.find('.gd__stack').trigger('keydown', { key: 'ArrowRight' })
    expect(w.find('.gd__stack').attributes('aria-label')).toContain('Foto 2 de 3')
    await w.find('.gd__hint').trigger('click')
    expect(w.find('.gd__stack').attributes('aria-label')).toContain('Foto 3 de 3')
    await w.find('.gd__stack').trigger('keydown', { key: 'ArrowLeft' })
    expect(w.find('.gd__stack').attributes('aria-label')).toContain('Foto 2 de 3')
  })

  it('arrastrar de lado la manda al fondo; un toque abre el visor', async () => {
    const w = render(GalleryDeck, { photos })
    const stack = w.find('.gd__stack')
    const pointer = (type: string, x: number) =>
      stack.trigger(type, { pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: x, clientY: 100 })
    await pointer('pointerdown', 200)
    await pointer('pointermove', 90)
    await pointer('pointerup', 90)
    expect(stack.attributes('aria-label')).toContain('Foto 2 de 3')

    await pointer('pointerdown', 150)
    await pointer('pointerup', 152)
    expect(stack.attributes('aria-label')).toContain('Foto 2 de 3')
    expect(w.find('[role="dialog"]').exists() || w.findComponent({ name: 'PhotoViewer' }).exists()).toBe(true)
  })

  it('sin fotos no hay pila ni rótulo', () => {
    const w = render(GalleryDeck, { photos: [] })
    expect(w.find('.gd__stack').exists()).toBe(false)
    expect(w.find('.gd__hint').exists()).toBe(false)
  })
})

describe('ubicación bolsillo', () => {
  it('la tarjeta con foto, rótulo, nombre, dirección y «Cómo llegar» al mapa; el bolsillo al frente', () => {
    const w = render(LocationPocket, { title: 'La celebración será en', button: 'Cómo llegar' })
    expect(w.find('.bp__card').classes()).toContain('paper-card')
    expect(w.find('.bp__img').attributes('src')).toBe('/salon.webp')
    expect(w.find('.bp__label').text()).toBe('La celebración será en')
    expect(w.find('.bp__name').text()).toBe('Salón de Eventos Centala')
    expect(w.find('.bp__address').text()).toBe('Blvd. Colosio 100, Pachuca, Hgo.')
    const button = w.find('a.bp__button')
    expect(button.attributes('href')).toBe('https://maps.example/centala')
    expect(button.text()).toContain('Cómo llegar')
    expect(w.find('.bp__pocket').attributes('aria-hidden')).toBe('true')
  })

  it('con lugares propios usa el primero y, sin su foto, la del salón', () => {
    const places = [
      { label: 'Recepción', name: 'Jardín Las Rosas', time: null, address: 'Calle 1', maps_url: 'https://m/1', photo: null },
    ]
    const w = render(LocationPocket, { places })
    expect(w.find('.bp__name').text()).toBe('Jardín Las Rosas')
    expect(w.find('.bp__img').attributes('src')).toBe('/salon.webp')
    expect(w.find('a.bp__button').attributes('href')).toBe('https://m/1')
  })

  it('con varios lugares los pone en la misma tarjeta, cada uno con rótulo, hora y botón', () => {
    const places = [
      { label: 'Misa', name: 'Parroquia', time: '15:00', address: 'Col. ISSSTE', maps_url: 'https://m/1', photo: null },
      { label: 'Recepción', name: 'Centala', time: '16:30', address: 'Pachuca', maps_url: 'https://m/2', photo: '/s.webp' },
    ]
    const w = render(LocationPocket, { places })
    expect(w.findAll('.bp__name').map((n) => n.text())).toEqual(['Parroquia', 'Centala'])
    expect(w.findAll('.bp__kicker')).toHaveLength(2)
    expect(w.find('.bp__kicker').text()).toMatch(/^Misa · 3/)
    expect(w.findAll('a.bp__button').map((a) => a.attributes('href'))).toEqual(['https://m/1', 'https://m/2'])
    expect(w.findAll('.bp__img').map((i) => i.attributes('src'))).toEqual(['/s.webp'])
    expect(w.findAll('.bp__rule')).toHaveLength(1)
    // la misa sin foto lleva el dibujo grande de la parroquia; la recepción, su foto
    expect(w.findAll('.bp__drawing')).toHaveLength(1)
    expect(render(LocationPocket, { places: [{ ...places[0], kind: 'religious' }, places[1]] }).find('.bp__drawing-svg').html()).toContain('M8 43V18h7v25')
  })
})

describe('foto expandir', () => {
  it('la foto de la sección (o la del evento) en una pista alta con su marco y su leyenda', () => {
    reduceMotion(false)
    const w = render(PhotoExpand, { image: '/dama.webp', text: 'Quince años, un solo día' })
    expect(w.find('.pe__img').attributes('src')).toBe('/dama.webp')
    expect(w.find('.pe__border').exists()).toBe(true)
    expect(w.find('[data-text="text"]').text()).toBe('Quince años, un solo día')
    expect(w.find('.pe').classes()).not.toContain('pe--still')
    expect(render(PhotoExpand, {}).find('.pe__img').attributes('src')).toBe('/retrato.webp')
  })

  it('con menos movimiento es la foto a sangre, quieta', () => {
    reduceMotion(true)
    const w = render(PhotoExpand, { image: '/dama.webp', text: 'Leyenda' })
    expect(w.find('.pe').classes()).toContain('pe--still')
  })
})
