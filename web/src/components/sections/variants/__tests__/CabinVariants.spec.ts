import QuoteLetter from '../QuoteLetter.vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import { loadTheme, themeAssets } from '@/themes'
import type { EventConfig, ResolvedSection } from '@/types/event'
import ClosingCherubs from '../ClosingCherubs.vue'
import CountdownOdometer from '../CountdownOdometer.vue'
import GalleryStrips from '../GalleryStrips.vue'
import HeroPhotoBooth from '../HeroPhotoBooth.vue'
import LocationScript from '../LocationScript.vue'
import SaveTheDateSheet from '../SaveTheDateSheet.vue'

const EVENT = {
  type: 'boda',
  title: 'Boda de Ana & Luis',
  starts_at: '2027-04-17T00:00:00-06:00',
  timezone: 'America/Mexico_City',
  celebrant: { short_name: 'Ana & Luis', full_name: 'Ana & Luis' },
  venue: { name: 'Jardín', display_name: 'Jardín', city: 'Pachuca', address: 'Calle 1', maps_url: 'https://maps.test' },
  locations: [],
  media: {},
}

function render(component: unknown, section: Record<string, unknown> = {}) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => EVENT as unknown as EventConfig),
          resolveAsset: computed(() => (path?: string | null) => path ?? null),
        })
        return () =>
          h(component as never, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
    { attachTo: document.body },
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2027-04-15T23:59:50-06:00'))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('tema cabina', () => {
  it('registra sus seis diseños y sus piezas', async () => {
    expect(sectionVariants['hero-envelope'].cabina).toBeTypeOf('function')
    expect(sectionVariants.location.caligrafia).toBeTypeOf('function')
    expect(sectionVariants['save-the-date'].hoja).toBeTypeOf('function')
    expect(sectionVariants.countdown.odometro).toBeTypeOf('function')
    expect(sectionVariants.gallery.tiras).toBeTypeOf('function')
    expect(sectionVariants.closing.querubines).toBeTypeOf('function')
    const theme = await loadTheme('cabina')
    const assets = themeAssets('cabina')
    for (const section of Object.values(theme!.sections)) {
      for (const file of Object.values(section.decor ?? {})) expect(assets[file]).toBeTruthy()
    }
  })
})

describe('portada de cabina', () => {
  const section = { decor: { strip_1: '/1.webp', strip_2: '/2.webp', strip_3: '/3.webp' }, initials: 'A L' }

  it('se entra tocando el marco y aparece el collage con la fecha y las iniciales', async () => {
    const w = render(HeroPhotoBooth, { ...section, decor: { ...section.decor, locket: null } })
    expect(w.findAll('.pb__strip--booth img')).toHaveLength(3)
    await w.find('.pb__cabin').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
    expect(w.find('.pb__booth').exists()).toBe(false)
    expect(w.find('.pb__date').text()).toBe('17.04.27')
    expect(w.findAll('.pb__word').map((n) => n.text())).toEqual(['Save', 'the', 'Date'])
    expect(w.findAll('.pb__strip--hero img')).toHaveLength(3)
    expect(w.findAll('.pb__initial')).toHaveLength(0) // sin relicario no hay dónde
  })

  it('pone las iniciales sobre el relicario', async () => {
    const w = render(HeroPhotoBooth, { ...section, decor: { ...section.decor, locket: '/r.webp' } })
    await w.find('.pb__cabin').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
    expect(w.findAll('.pb__initial').map((n) => n.text())).toEqual(['A', 'L'])
  })
})

describe('cuenta de odómetro', () => {
  it('pinta días, horas, minutos y segundos y solo cambia el dígito necesario', async () => {
    const w = render(CountdownOdometer)
    const digits = () => w.findAll('.co__digits').map((n) => n.text())
    expect(digits()).toEqual(['1', '00', '00', '10'])
    const before = w.findAll('.od__n').map((n) => n.element)
    await vi.advanceTimersByTimeAsync(1000)
    await nextTick()
    expect(w.find('[role="timer"]').attributes('aria-label')).toContain('9 segundos')
    // Los dígitos que no cambiaron son el mismo elemento.
    expect(w.findAll('.od__n')[0]!.element).toBe(before[0])
    expect(w.findAll('.od__n')[1]!.element).toBe(before[1])
  })
})

describe('calendario en hoja', () => {
  it('marca el 17 con el corazón y, sin hora, guarda el día completo', () => {
    const w = render(SaveTheDateSheet, { show_time: false })
    expect(w.find('.is-event .calendar__day').text()).toBe('17')
    expect(w.find('.calendar__heart').exists()).toBe(true)
    expect(decodeURIComponent(w.find('a').attributes('href')!)).toContain('dates=20270417/20270418')
  })
})

describe('lugar, tiras y cierre', () => {
  it('el lugar sale sin hora cuando la sección no la trae', () => {
    const w = render(LocationScript, { places: [{ label: '', name: 'Jardín', address: 'Calle 1', maps_url: 'https://maps.test' }] })
    expect(w.find('.lc__name').text()).toBe('Jardín')
    expect(w.findAll('.lc__detail')).toHaveLength(1)
    expect(w.find('a').attributes('href')).toBe('https://maps.test')
  })

  it('reparte las fotos en dos tiras', () => {
    const photos = [1, 2, 3, 4, 5].map((i) => ({ photo: `/${i}.webp`, caption: '' }))
    const w = render(GalleryStrips, { photos })
    expect(w.findAll('.gs__strip').map((s) => s.findAll('img').length)).toEqual([3, 2])
  })

  it('el cierre trae los querubines y los nombres', () => {
    const w = render(ClosingCherubs, { decor: { cherubs: '/q.svg' }, text: 'Pronto' })
    expect(w.find('img').attributes('src')).toBe('/q.svg')
    expect(w.find('.ch__names').text()).toBe('Ana & Luis')
  })
})

describe('QuoteLetter', () => {
  const render = (text: string) =>
    mount(QuoteLetter, { props: { section: { text } as never } })

  it('reparte cada renglón: apertura, destacado, cuerpo y cierre', () => {
    const wrapper = render('Uno\nDos\nTres\nCuatro\nCinco')
    expect(wrapper.find('.ql__lead').text()).toBe('Uno')
    expect(wrapper.find('.ql__highlight').text()).toBe('Dos')
    expect(wrapper.findAll('.ql__body').map((p) => p.text())).toEqual(['Tres', 'Cuatro'])
    expect(wrapper.find('.ql__closing').text()).toBe('Cinco')
  })

  it('con un solo renglón sale como párrafo', () => {
    const wrapper = render('Solo una frase')
    expect(wrapper.find('.ql__body').text()).toBe('Solo una frase')
    expect(wrapper.find('.ql__highlight').exists()).toBe(false)
  })
})
