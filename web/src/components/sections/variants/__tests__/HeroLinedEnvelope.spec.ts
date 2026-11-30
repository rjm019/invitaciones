import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick } from 'vue'
import { provideEvent } from '@/composables/useEvent'
import { providePreview, type PreviewOptions } from '@/composables/usePreview'
import starLiningUrl from '@/themes/_shared/assets/forro-estrellas.svg?url'
import type { EventConfig, ResolvedSection } from '@/types/event'
import HeroLinedEnvelope from '../HeroLinedEnvelope.vue'

const music = vi.hoisted(() => ({ play: vi.fn() }))
vi.mock('@/composables/useMusic', () => ({ useMusic: () => music }))

function reduceMotion(on: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: on && query.includes('reduce'),
    addEventListener() {},
    removeEventListener() {},
  }))
}

function render(
  preview: PreviewOptions | null,
  decor: Record<string, string | null> = {},
  options: Partial<ResolvedSection> = {},
  palette: Record<string, string> = {},
  texts: { title?: string } = {},
  celebrant = 'Annie Sofía',
) {
  const section = {
    ...options,
    decor,
    button: 'Toca para abrir',
    title: 'Acompáñame a celebrar',
    subtitle: 'Mis XV años',
    initials: 'AS',
    ...texts,
  }
  const event = {
    palette,
    title: 'XV de Annie',
    starts_at: '2027-01-30T16:30:00-06:00',
    timezone: 'America/Mexico_City',
    celebrant: { short_name: celebrant, full_name: celebrant },
    venue: { name: 'Salón', city: 'Pachuca' },
  }
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => event as unknown as EventConfig),
          resolveAsset: computed(() => (path?: string | null) => path ?? null),
        })
        providePreview(() => preview)
        return () => h(HeroLinedEnvelope, { section: section as unknown as ResolvedSection })
      },
    }),
  )
}

describe('portada sobre-forro', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    music.play.mockClear()
    vi.useRealTimers()
  })

  it('cerrado: sobre con solapa, bolsa, solapa de abajo, lacre y rótulo; sin cinta ni moño', () => {
    reduceMotion(false)
    const wrapper = render(null)
    expect(wrapper.find('.rn').classes()).toContain('rn--closed')
    for (const part of ['.rn__flap', '.rn__pocket', '.rn__bottom', '.rn__flap-shade', '.rn__lining', '.rn__seal', '.rn__hint']) {
      expect(wrapper.find(part).exists(), part).toBe(true)
    }
    for (const gone of ['.rn__tie', '.rn__band', '.rn__bow', '[data-thread-start]']) {
      expect(wrapper.find(gone).exists(), gone).toBe(false)
    }
    expect(wrapper.find('.rn__hint').text()).toBe('Toca para abrir')
  })

  it('el lacre: la imagen de la ranura `seal`; sin ella, el WaxSeal', () => {
    reduceMotion(false)
    const own = render(null, { seal: '/media/sello.webp' })
    expect(own.find('.rn__seal img').attributes('src')).toBe('/media/sello.webp')
    expect(own.find('.rn__seal svg').exists()).toBe(false)
    const fallback = render(null)
    expect(fallback.find('.rn__seal img').exists()).toBe(false)
    expect(fallback.find('.rn__seal svg').exists()).toBe(true)
  })

  it('sin forro con `lining` null: por dentro, el mismo papel', () => {
    reduceMotion(false)
    const wrapper = render(null, { lining: null })
    expect(wrapper.find('.rn__lining').exists()).toBe(false)
    expect(wrapper.find('.rn__stage').attributes('style') ?? '').not.toContain('--rn-lining')
  })

  it('sin opciones nuevas no hay costura, cielo, estrellas en el forro ni sobre oscuro', () => {
    reduceMotion(false)
    const wrapper = render(null, {}, {}, { envelope: '#e9c6d6' })
    for (const part of ['.rn__stitch', '.rn__sky', '.rn__lining--stars']) {
      expect(wrapper.find(part).exists(), part).toBe(false)
    }
    expect(wrapper.find('.rn').classes()).not.toContain('rn--dark')
    expect(wrapper.find('.rn__stage').attributes('style')).toContain('toile-rosas')
  })

  it('costura de puntos, cielo y forro de estrellas', () => {
    reduceMotion(false)
    const wrapper = render(
      null,
      {},
      { stitching: 'dots', ornaments: 'celestial', lining_pattern: 'stars' },
    )
    // solapa (por fuera y por dentro), solapa de abajo y contorno
    expect(wrapper.findAll('.rn__stitch')).toHaveLength(4)
    expect(wrapper.findAll('.rn__spark')).toHaveLength(8)
    // las estrellas van solo en la solapa: el interior es liso, así no se parten en el doblez
    expect(wrapper.findAll('.rn__lining--stars')).toHaveLength(1)
    expect(wrapper.find('.rn__body .rn__lining').exists()).toBe(false)
    expect(wrapper.find('.rn__stage').attributes('style')).toContain(starLiningUrl)
  })

  it('una imagen propia de forro (o "ninguna") gana al de estrellas', () => {
    reduceMotion(false)
    const own = render(null, { lining: '/media/forro.webp' }, { lining_pattern: 'stars' })
    expect(own.find('.rn__lining--stars').exists()).toBe(false)
    expect(own.find('.rn__stage').attributes('style')).toContain('/media/forro.webp')
    const none = render(null, { lining: null }, { lining_pattern: 'stars' })
    expect(none.find('.rn__lining').exists()).toBe(false)
  })

  it('con un sobre oscuro cambia sombras y brillos', () => {
    reduceMotion(false)
    const wrapper = render(null, {}, {}, { envelope: '#7a1626' })
    expect(wrapper.find('.rn').classes()).toContain('rn--dark')
  })

  it('sin la opción no hay encabezado arriba del sobre', () => {
    reduceMotion(false)
    expect(render(null).find('.rn__heading').exists()).toBe(false)
  })

  it('con encabezado: título, frase y fecha corta sobre el sobre cerrado; abierto ya no están', () => {
    reduceMotion(false)
    const closed = render(null, {}, { heading: 'above' })
    const heading = closed.find('.rn__heading')
    expect(heading.find('[data-text="title"]').text()).toBe('Acompáñame a celebrar')
    expect(heading.find('[data-text="subtitle"]').text()).toBe('Mis XV años')
    expect(heading.find('[data-text="date"]').text()).toBe('30.01.2027')
    const open = render({ envelopeOpen: true, muted: true }, {}, { heading: 'above' })
    expect(open.find('.rn__heading').exists()).toBe(false)
  })

  it('al tocar: suena la música y pasa de closed a opening y luego a open', async () => {
    vi.useFakeTimers()
    reduceMotion(false)
    const wrapper = render(null)
    await wrapper.find('.rn__hint').trigger('click')
    expect(music.play).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.rn').classes()).toContain('rn--opening')
    await wrapper.find('.rn__stage').trigger('click')
    expect(music.play).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(6000)
    await nextTick()
    expect(wrapper.find('.rn').classes()).toContain('rn--open')
    expect(wrapper.find('.rn__seal').exists()).toBe(false)
  })

  it('la tarjeta lleva los textos del config y el monograma', () => {
    reduceMotion(true)
    const wrapper = render(null)
    expect(wrapper.find('.rn__card').classes()).toContain('paper-card')
    expect(wrapper.find('.rn__title').text()).toBe('Acompáñame a celebrar')
    expect(wrapper.find('.rn__subtitle').text()).toBe('Mis XV años')
    expect(wrapper.find('.rn__name').text()).toBe('Annie Sofía')
    expect(wrapper.find('.rn__date').text()).toBe('sábado 30 de enero 2027')
    expect(wrapper.find('.rn__city').text()).toBe('Pachuca')
    expect(wrapper.find('.rn__monogram').exists()).toBe(true)
  })

  it('con "reducir movimiento" llega abierta, sin lacre ni rótulo', () => {
    reduceMotion(true)
    const calm = render(null)
    expect(calm.find('.rn').classes()).toEqual(expect.arrayContaining(['rn--open', 'rn--calm']))
    expect(calm.find('.rn__hint').exists()).toBe(false)
  })

  it('con "reducir movimiento" en el gestor, tocar abre sin animación', async () => {
    reduceMotion(true)
    const wrapper = render({ envelopeOpen: false, muted: true })
    expect(wrapper.find('.rn').classes()).toContain('rn--closed')
    await wrapper.find('.rn__hint').trigger('click')
    await nextTick()
    expect(music.play).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.rn').classes()).toContain('rn--open')
  })

  it('con las ranuras, cada pieza es su foto y se apagan los dibujos encima', () => {
    reduceMotion(false)
    const wrapper = render(
      null,
      {
        envelope_pocket: '/a/bolsa.webp',
        envelope_flap: '/a/solapa.webp',
        envelope_flap_lining: '/a/forro.webp',
        envelope_inside: '/a/interior.webp',
        star: '/a/e4.webp',
        star_five: '/a/e5.webp',
      },
      { stitching: 'dots', ornaments: 'celestial', lining_pattern: 'stars' },
    )
    for (const [part, file] of [
      ['.rn__pocket', 'bolsa'],
      ['.rn__face--front', 'solapa'],
      ['.rn__face--back', 'forro'],
      ['.rn__body', 'interior'],
    ]) {
      expect(wrapper.find(part!).attributes('style'), part).toContain(`/a/${file}.webp`)
      expect(wrapper.find(part!).classes(), part).toContain('is-photo')
    }
    for (const gone of ['.rn__stitch', '.rn__bottom', '.rn__lining']) {
      expect(wrapper.find(gone).exists(), gone).toBe(false)
    }
    expect(wrapper.find('.rn').classes()).toContain('rn--photo')
    const sparks = wrapper.findAll('.rn__spark').map((s) => s.attributes('src'))
    expect(new Set(sparks)).toEqual(new Set(['/a/e4.webp', '/a/e5.webp']))
  })

  it('la foto en la tarjeta es opcional: con `photo_card` y foto reemplaza al monograma', () => {
    reduceMotion(false)
    const without = render(null, {}, { image: '/media/retrato.webp' })
    expect(without.find('.rn__portrait').exists()).toBe(false)
    expect(without.find('.rn__monogram').exists()).toBe(true)
    const empty = render(null, {}, { photo_card: true })
    expect(empty.find('.rn__portrait').exists()).toBe(false)
    expect(empty.find('.rn__monogram').exists()).toBe(true)
    const own = render(null, {}, { photo_card: true, image: '/media/retrato.webp' })
    expect(own.find('.rn__photo').attributes('src')).toBe('/media/retrato.webp')
    expect(own.find('.rn__card').classes()).toContain('rn__card--photo')
    expect(own.find('.rn__monogram').exists()).toBe(false)
    expect(own.find('.rn__name').text()).toBe('Annie Sofía')
  })

  it('sin la ranura `cover` no hay cubierta y la tarjeta conserva su título', () => {
    reduceMotion(false)
    const wrapper = render(null, {}, { heading: 'above' })
    expect(wrapper.find('.rn-cover').exists()).toBe(false)
    expect(wrapper.find('.rn').classes()).not.toContain('rn--covered')
    expect(wrapper.find('.rn__heading').exists()).toBe(true)
    expect(wrapper.find('.rn__title').exists()).toBe(true)
  })

  it('con cubierta: la imagen con nombre, frase y fecha; sin encabezado, rótulo del sobre ni «Invitación»', () => {
    reduceMotion(false)
    const wrapper = render(
      null,
      { cover: '/a/cubierta.webp' },
      { heading: 'above' },
      {},
      { title: 'Valentina' },
      'Valentina',
    )
    const cover = wrapper.find('.rn-cover')
    expect(cover.find('img').attributes('src')).toBe('/a/cubierta.webp')
    expect(cover.find('.rn-cover__name').text()).toBe('Valentina')
    expect(cover.find('.rn-cover__label').exists()).toBe(false)
    expect(cover.find('.rn-cover__phrase').text()).toBe('Mis XV años')
    expect(cover.find('.rn-cover__date').text()).toBe('30.01.2027')
    expect(cover.find('.rn-cover__hint').text()).toBe('Toca para abrir')
    expect(wrapper.find('.rn__heading').exists()).toBe(false)
    expect(wrapper.find('.rn__hint').exists()).toBe(false)
    // el título es el nombre: la tarjeta no lo repite
    expect(wrapper.find('.rn__title').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Invitación')
    wrapper.unmount()
  })

  it('con cubierta y sin título, arriba va el nombre', () => {
    reduceMotion(false)
    const wrapper = render(null, { cover: '/a/cubierta.webp' }, {}, {}, { title: undefined }, 'Valentina')
    expect(wrapper.find('.rn-cover__name').text()).toBe('Valentina')
    expect(wrapper.text()).not.toContain('Invitación')
    wrapper.unmount()
  })

  it('con cubierta y rótulo: «Mis XV» arriba del nombre, sin repetir la frase', () => {
    reduceMotion(false)
    const wrapper = render(null, { cover: '/a/cubierta.webp' }, {}, {}, { title: 'Mis XV' }, 'Valentina')
    expect(wrapper.find('.rn-cover__label').text()).toBe('Mis XV')
    expect(wrapper.find('.rn-cover__name').text()).toBe('Valentina')
    expect(wrapper.find('.rn-cover__phrase').exists()).toBe(false)
    expect(wrapper.find('.rn__title').text()).toBe('Mis XV')
    expect(wrapper.text()).not.toContain('Invitación')
    wrapper.unmount()
  })

  it('sin `full_photo` o sin foto no hay foto completa', () => {
    reduceMotion(false)
    expect(render(null, {}, { image: '/media/retrato.webp' }).find('.rn-full').exists()).toBe(false)
    expect(render(null, {}, { full_photo: true }).find('.rn-full').exists()).toBe(false)
  })

  it('foto completa: la tarjeta sale con la foto, crece y quedan la foto y sus textos', async () => {
    vi.useFakeTimers()
    reduceMotion(false)
    const wrapper = render(
      null,
      { cover: '/a/cubierta.webp' },
      { photo_card: true, full_photo: true, image: '/media/retrato.webp' },
      {},
      { title: 'Mis XV' },
      'Valentina',
    )
    expect(wrapper.find('.rn-full').classes()).toContain('is-waiting')
    expect(wrapper.find('.rn__card--whole .rn__photo').exists()).toBe(true)
    expect(wrapper.find('.rn__card h1').exists()).toBe(false)
    await wrapper.find('.rn-cover').trigger('click')
    vi.advanceTimersByTime(5300)
    await nextTick()
    expect(wrapper.find('.rn-full').classes()).toContain('is-growing')
    expect(wrapper.find('.rn__stage').exists()).toBe(true)
    vi.advanceTimersByTime(1500)
    await nextTick()
    expect(wrapper.find('.rn-full').classes()).toContain('is-open')
    expect(wrapper.find('.rn__stage').exists()).toBe(false)
    expect(wrapper.find('.rn-full__photo').attributes('src')).toBe('/media/retrato.webp')
    expect(wrapper.find('.rn-full__title').text()).toBe('Mis XV')
    expect(wrapper.find('.rn-full__name').text()).toBe('Valentina')
    expect(wrapper.find('.rn-full__date').text()).toBe('sábado 30 de enero 2027')
    expect(wrapper.find('.rn-full__city').text()).toBe('Pachuca')
    expect(wrapper.findAll('h1')).toHaveLength(1)
    wrapper.unmount()
  })

  it('foto completa con "reducir movimiento": ya abierta, sin sobre', () => {
    reduceMotion(true)
    const wrapper = render(null, {}, { full_photo: true, image: '/media/retrato.webp' })
    expect(wrapper.find('.rn-full').classes()).toContain('is-open')
    expect(wrapper.find('.rn__stage').exists()).toBe(false)
  })

  it('con cubierta: tocar cualquier parte suena la música, se desvanece y sale del DOM', async () => {
    vi.useFakeTimers()
    reduceMotion(false)
    const wrapper = render(null, { cover: '/a/cubierta.webp' })
    await wrapper.find('.rn-cover').trigger('click')
    expect(music.play).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.rn-cover').classes()).toContain('is-leaving')
    vi.advanceTimersByTime(2000)
    await nextTick()
    expect(wrapper.find('.rn-cover').exists()).toBe(false)
    expect(wrapper.find('.rn').classes()).toContain('rn--opening')
    vi.advanceTimersByTime(6000)
    await nextTick()
    expect(wrapper.find('.rn').classes()).toContain('rn--open')
    wrapper.unmount()
  })

  it('con cubierta: el rótulo es un botón que abre una sola vez', async () => {
    reduceMotion(false)
    const wrapper = render(null, { cover: '/a/cubierta.webp' })
    expect(wrapper.find('button.rn-cover__hint').attributes('tabindex')).toBe('0')
    await wrapper.find('.rn-cover__hint').trigger('click')
    expect(music.play).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('con cubierta y "reducir movimiento" llega abierta, sin cubierta', () => {
    reduceMotion(true)
    const calm = render(null, { cover: '/a/cubierta.webp' })
    expect(calm.find('.rn').classes()).toContain('rn--open')
    expect(calm.find('.rn-cover').exists()).toBe(false)
  })

  it('con `star-burst`, el estallido nace al tocar el sobre; sin el efecto no existe', async () => {
    reduceMotion(false)
    const wrapper = render(null, {}, { effects: ['star-burst'] })
    expect(wrapper.find('.fx-burst').exists()).toBe(false)
    await wrapper.find('.rn__hint').trigger('click')
    expect(wrapper.findAll('.fx-burst__star')).toHaveLength(20)
    const plain = render(null)
    await plain.find('.rn__hint').trigger('click')
    expect(plain.find('.fx-burst').exists()).toBe(false)
    wrapper.unmount()
    plain.unmount()
  })
})
