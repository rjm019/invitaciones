import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick } from 'vue'
import { provideEvent } from '@/composables/useEvent'
import { providePreview, type PreviewOptions } from '@/composables/usePreview'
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

function render(preview: PreviewOptions | null) {
  const section = {
    decor: {},
    button: 'Toca para abrir',
    title: 'Acompáñame a celebrar',
    subtitle: 'Mis XV años',
    initials: 'AS',
  }
  const event = {
    title: 'XV de Annie',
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

  it('cerrado: sobre con solapa, lacre y rótulo', () => {
    reduceMotion(false)
    const wrapper = render(null)
    expect(wrapper.find('.rn').classes()).toContain('rn--closed')
    for (const part of ['.rn__flap', '.rn__lining', '.rn__seal', '.rn__hint']) {
      expect(wrapper.find(part).exists(), part).toBe(true)
    }
    expect(wrapper.find('.rn__hint').text()).toBe('Toca para abrir')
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
})
