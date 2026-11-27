import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick } from 'vue'
import { provideEvent } from '@/composables/useEvent'
import { providePreview, type PreviewOptions } from '@/composables/usePreview'
import { sectionVariants } from '@/components/sectionVariants'
import { loadTheme } from '@/themes'
import type { EventConfig, ResolvedSection } from '@/types/event'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import HeroRibbonEnvelope from '../HeroRibbonEnvelope.vue'

// La música es una sola para toda la invitación: aquí solo importa si la portada la inicia.
const music = vi.hoisted(() => ({ play: vi.fn() }))
vi.mock('@/composables/useMusic', () => ({ useMusic: () => music }))

function reduceMotion(on: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: on && query.includes('reduce'),
    addEventListener() {},
    removeEventListener() {},
  }))
}

function render(preview: PreviewOptions | null, image: string | null = '/foto.jpg') {
  const section = { decor: {}, button: 'Toca para abrir', image }
  const event = {
    title: 'XV de Annie',
    subtitle: 'mis XV',
    starts_at: '2027-01-30T16:30:00-06:00',
    timezone: 'America/Mexico_City',
    celebrant: { short_name: 'Annie Sofía', full_name: 'Annie Sofía' },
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
        return () => h(HeroRibbonEnvelope, { section: section as unknown as ResolvedSection })
      },
    }),
  )
}

describe('portada sobre-liston', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    music.play.mockClear()
    vi.useRealTimers()
  })

  it('es un diseño de portada registrado', () => {
    expect(sectionVariants['hero-envelope']['sobre-liston']).toBeTypeOf('function')
  })

  it('el tema seda la usa como portada', async () => {
    expect((await loadTheme('seda'))?.sections['hero-envelope'].variant).toBe('sobre-liston')
  })

  it('cerrado: sobre vertical con listón, moño, lacre, ramita, rótulos y ▶', () => {
    reduceMotion(false)
    const wrapper = render(null)
    expect(wrapper.find('.rl').classes()).toContain('rl--closed')
    for (const part of ['.rl__flap', '.rl__ribbon', '.rl__bow', '.rl__seal', '.rl__sprig', '.rl__play']) {
      expect(wrapper.find(part).exists(), part).toBe(true)
    }
    expect(wrapper.find('.rl__to').text()).toBe('Para ti')
    expect(wrapper.find('.rl__hint').text()).toBe('Toca para abrir')
    expect(wrapper.find('.rl__bow').classes()).toContain('is-tied')
  })

  it('al tocar: suena la música, el moño se afloja y pasa de closed a opening y luego a open', async () => {
    vi.useFakeTimers()
    reduceMotion(false)
    const play = music.play
    const wrapper = render(null)
    await wrapper.find('.rl__play').trigger('click')
    expect(play).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.rl').classes()).toContain('rl--opening')
    expect(wrapper.find('.rl__bow').classes()).not.toContain('is-tied')
    // un segundo toque no vuelve a empezar
    await wrapper.find('.rl__stage').trigger('click')
    expect(play).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(7000)
    await nextTick()
    expect(wrapper.find('.rl').classes()).toContain('rl--open')
    expect(wrapper.find('.rl__flap').exists()).toBe(false)
  })

  it('abierta: foto, «mis XV», el nombre letra a letra y la fecha larga del evento', async () => {
    reduceMotion(true)
    const wrapper = render(null)
    expect(wrapper.find('.rl').classes()).toContain('rl--open')
    expect(wrapper.find('.rl__photo').attributes('style')).toContain('/foto.jpg')
    expect(wrapper.find('.rl__subtitle').text()).toBe('mis XV')
    expect(wrapper.find('.rl__name').attributes('aria-label')).toBe('Annie Sofía')
    expect(wrapper.findAll('.rl__letter')).toHaveLength(10)
    expect(wrapper.findAll('.rl__word')).toHaveLength(2)
    expect(wrapper.find('.rl__date').text()).toBe('Sábado 30 de enero · 2027')
  })

  it('con "reducir movimiento" ya llega abierta, quieta y sin tocar', () => {
    reduceMotion(true)
    const calm = render(null)
    expect(calm.find('.rl').classes()).toEqual(expect.arrayContaining(['rl--open', 'rl--calm']))
    expect(calm.find('.rl__ribbon').exists()).toBe(false)
    expect(calm.find('.rl__play').exists()).toBe(false)
  })

  it('con "reducir movimiento" en el gestor, tocar abre sin animación y suena la música', async () => {
    reduceMotion(true)
    const play = music.play
    const wrapper = render({ envelopeOpen: false, muted: true })
    expect(wrapper.find('.rl').classes()).toContain('rl--closed')
    await wrapper.find('.rl__play').trigger('click')
    await nextTick()
    expect(play).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.rl').classes()).toContain('rl--open')
    expect(render({ envelopeOpen: true, muted: true }).find('.rl').classes()).toContain('rl--open')
  })

  it('el moño es de satén sólido y la tarjeta lleva la orilla de barba', () => {
    reduceMotion(false)
    const wrapper = render(null)
    expect(wrapper.find('.rl__bow').classes()).toContain('rb--solid')
    expect(wrapper.find('.rl__card').classes()).toContain('paper-deckle')
  })

  it('el lacre usa --seal-initials del tema salvo que la portada traiga `iniciales`', async () => {
    reduceMotion(false)
    document.documentElement.style.setProperty('--seal-initials', "'XV'")
    const themed = render(null)
    await nextTick()
    expect(themed.findComponent(WaxSeal).props('initials')).toBe('XV')
    document.documentElement.style.removeProperty('--seal-initials')
  })

  it('el lacre es borgoña con monograma caligráfico salvo que el tema pida oro y serif', async () => {
    reduceMotion(false)
    const plain = render(null)
    await nextTick()
    expect(plain.findComponent(WaxSeal).props('tone')).toBe('burgundy')
    expect(plain.findComponent(WaxSeal).props('plain')).toBe(false)

    document.documentElement.style.setProperty('--seal-tone', 'gold')
    document.documentElement.style.setProperty('--seal-serif', '1')
    const themed = render(null)
    await nextTick()
    expect(themed.findComponent(WaxSeal).props('tone')).toBe('gold')
    expect(themed.findComponent(WaxSeal).props('plain')).toBe(true)
    document.documentElement.style.removeProperty('--seal-tone')
    document.documentElement.style.removeProperty('--seal-serif')
  })
})
