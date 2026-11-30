import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, ref } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import MusicSax from '../MusicSax.vue'

const toggle = vi.fn()
const skip = vi.fn()
vi.mock('@/composables/useMusic', () => ({
  useMusic: () => ({
    state: ref({ available: true, playing: false, current: 30, duration: 120, error: null }),
    toggle,
    skip,
    playerInView: ref(false),
    spotifyHost: () => null,
    attachSpotify: () => {},
  }),
}))

function render(section: Record<string, unknown> = {}, files: Record<string, string> = {}) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => ({ sections: [], music: { spotify_url: null } }) as unknown as EventConfig),
          resolveAsset: computed(() => (name?: string | null) => files[name ?? ''] ?? null),
        })
        return () => h(MusicSax, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('música talón con saxofón', () => {
  it('es una variante de la música', () => {
    expect(sectionVariants['music-player']!.saxofon).toBeTypeOf('function')
  })

  it('el lacre es el botón y el avance sigue a la canción', async () => {
    const w = render()
    expect(w.find('.mx__ticket').classes()).toContain('paper-card')
    expect(w.find('[data-text="title"]').text()).toBe('Nuestra canción')
    expect(w.find('.mx__fill').attributes('style')).toContain('scaleX(0.25)')
    await w.find('.mx__seal').trigger('click')
    await w.find('.mx__skip--next').trigger('click')
    expect(toggle).toHaveBeenCalled()
    expect(skip).toHaveBeenCalledWith(10)
  })

  it('sin el archivo del saxofón no deja hueco; con él (o con la ranura) lo pinta', () => {
    const bare = render()
    expect(bare.find('.mx__sax').exists()).toBe(false)
    expect(bare.find('.mx__tear').exists()).toBe(false)
    const shared = render({}, { 'saxofon.webp': '/a/saxofon.webp' })
    expect(shared.find('.mx__sax').attributes('src')).toBe('/a/saxofon.webp')
    const own = render({ decor: { saxophone: '/media/otro.webp' } })
    expect(own.find('.mx__sax').attributes('src')).toBe('/media/otro.webp')
    const none = render({ decor: { saxophone: null } }, { 'saxofon.webp': '/a/saxofon.webp' })
    expect(none.find('.mx__sax').exists()).toBe(false)
  })

  it('con las ranuras del lacre, el botón es la foto de su estado', () => {
    expect(render().find('.mx__seal img').exists()).toBe(false)
    const w = render({ decor: { seal_play: '/a/play.webp', seal_pause: '/a/pausa.webp' } })
    expect(w.find('.mx__seal img').attributes('src')).toBe('/a/play.webp')
    expect(w.find('.mx__seal').attributes('aria-label')).toBe('Reproducir la música')
  })
})
