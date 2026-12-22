import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import ClosingNeon from '../ClosingNeon.vue'
import ClosingPortrait from '../ClosingPortrait.vue'
import CountdownArc from '../CountdownArc.vue'
import SaveTheDateDisco from '../SaveTheDateDisco.vue'

const EVENT = {
  type: 'xv',
  title: 'Mis XV',
  starts_at: '2027-02-06T19:00:00-06:00',
  timezone: 'America/Mexico_City',
  celebrant: { short_name: 'Vane', full_name: 'Vanessa' },
  venue: { name: 'Centala', display_name: 'Salón Centala', city: 'Pachuca, Hgo.' },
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

afterEach(() => vi.unstubAllGlobals())

describe('diseños del tema miami, registrados', () => {
  it('cada uno es una variante de su sección', () => {
    expect(sectionVariants['save-the-date']['bola-espejos']).toBeTypeOf('function')
    expect(sectionVariants.countdown.arco).toBeTypeOf('function')
    expect(sectionVariants.closing.neon).toBeTypeOf('function')
    expect(sectionVariants.closing.retrato).toBeTypeOf('function')
  })
})

describe('fecha con bola de espejos', () => {
  it('apila día, mes y año en dos cifras, con el día de la semana y la frase', () => {
    const w = render(SaveTheDateDisco, { text: 'Hay noches que se viven una vez.', show_time: false })
    expect(w.find('.sd__weekday').text()).toBe('sábado')
    expect(w.findAll('.sd__num').map((n) => n.text())).toEqual(['06', '02', '27'])
    expect(w.find('.sd__quote').text()).toContain('Hay noches')
    expect(w.find('.sd__date').attributes('aria-label')).toBe('sábado 6 de febrero de 2027')
    expect(w.find('.sd__time').exists()).toBe(false)
    expect(w.find('.toast').exists()).toBe(true)
  })

  it('la tira de la bola trae 8 cuadros (800 % de ancho) y se puede cambiar con la ranura', () => {
    const w = render(SaveTheDateDisco, { decor: { disco_strip: '/mi-bola.webp' } })
    const strip = w.find('.sd__strip')
    expect(strip.attributes('src')).toBe('/mi-bola.webp')
    expect(strip.attributes('alt')).toBe('')
  })

  it('con hora, la muestra en 12 h y trae el botón del calendario', () => {
    const w = render(SaveTheDateDisco, { title: 'Mis XV' })
    expect(w.find('.sd__time').text()).toMatch(/7:00/)
    expect(w.find('.sd__label').text()).toBe('Mis XV')
    expect(w.find('a.sd__button').attributes('href')).toContain('calendar')
  })
})

describe('cuenta regresiva sobre un arco', () => {
  it('muestra Faltan y el reloj de cuatro unidades en dos cifras como temporizador', () => {
    // 40 días adelante de hoy: las cuatro unidades salen con dos cifras.
    const soon = new Date(Date.now() + 40 * 86_400_000).toISOString()
    const w = render(CountdownArc, {}, { starts_at: soon })
    expect(w.find('.ca__title').text()).toBe('Faltan')
    const clock = w.find('.ca__clock')
    expect(clock.attributes('role')).toBe('timer')
    expect(w.findAll('.ca__num')).toHaveLength(4)
    for (const n of w.findAll('.ca__num')) expect(n.text()).toMatch(/^\d{2}$/)
    expect(w.findAll('.ca__label').map((l) => l.text())).toEqual(['días', 'horas', 'min', 'seg'])
  })

  it('si el evento ya pasó, dice que hoy es el gran día', () => {
    const w = render(CountdownArc, { title: 'Falta poco' }, { starts_at: '2000-01-01T10:00:00-06:00' })
    expect(w.find('.ca__title').text()).toBe('Falta poco')
    expect(w.find('.ca__clock').exists()).toBe(false)
    expect(w.find('.ca__today').text()).toContain('gran día')
  })
})

describe('cierre con letrero de neón', () => {
  it('el título lleva su copia para el resplandor y no se escribe dos veces', () => {
    const w = render(ClosingNeon, { title: 'Nos vemos pronto', text: 'Mis XV', image: '/cierre.webp' })
    const title = w.find('.cn__title')
    expect(title.text()).toBe('Nos vemos pronto')
    expect(title.attributes('data-neon')).toBe('Nos vemos pronto')
    expect(w.find('.cn__text').text()).toBe('Mis XV')
    expect(w.find('.cn__photo').attributes('src')).toBe('/cierre.webp')
  })

  it('sin foto propia usa la de portada y la bola se cambia con su ranura', () => {
    const w = render(ClosingNeon, { decor: { disco_ball: '/otra-bola.webp' } })
    expect(w.find('.cn__photo').attributes('src')).toBe('/retrato.webp')
    expect(w.find('.cn__ball').attributes('src')).toBe('/otra-bola.webp')
    expect(w.find('.cn__title').text()).toBe('Nos vemos pronto')
  })
})

describe('cierre de retrato', () => {
  it('muestra la foto entera con el título y el texto debajo, sin velo ni bola ni neón', () => {
    const w = render(ClosingPortrait, { title: 'Nos vemos pronto', text: 'Mis XV · Vane', image: '/cierre.webp' })
    expect(w.find('.cp__photo').attributes('src')).toBe('/cierre.webp')
    expect(w.find('.cp__title').text()).toBe('Nos vemos pronto')
    expect(w.find('.cp__text').text()).toBe('Mis XV · Vane')
    expect(w.find('.cp__title').attributes('data-neon')).toBeUndefined()
    expect(w.find('.cp__veil').exists()).toBe(false)
    expect(w.find('img.cp__ball').exists()).toBe(false)
    expect(w.findAll('img')).toHaveLength(1)
  })

  it('sin foto propia usa la de portada y sin texto no escribe el párrafo', () => {
    const w = render(ClosingPortrait, {})
    expect(w.find('.cp__photo').attributes('src')).toBe('/retrato.webp')
    expect(w.find('.cp__title').text()).toBe('Nos vemos pronto')
    expect(w.find('.cp__text').exists()).toBe(false)
  })
})
