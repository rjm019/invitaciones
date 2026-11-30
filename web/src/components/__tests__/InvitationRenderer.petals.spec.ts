import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import type { EventConfig } from '@/types/event'

const list = [
  { id: 'hero', type: 'hero', slot: 'full' },
  { id: 'a', type: 'x', slot: 'full' },
]
// Lo que cada prueba le agrega al tema.
const manifest = vi.hoisted(() => ({ extra: {} as Record<string, unknown> }))
vi.mock('@/themes', () => ({
  loadTheme: async () => ({ id: 't', fonts: {}, panels: [], edges: [], ...manifest.extra }),
  themeAssets: () => ({ 'e4.webp': '/a/e4.webp', 'e5.webp': '/a/e5.webp' }),
}))
vi.mock('@/services/sectionService', () => ({
  resolveSections: () => list,
  withContent: (s: unknown) => s,
  withPanels: (s: unknown) => s,
  withEdges: (s: unknown) => s,
  placeOnDesktop: (s: unknown) => s,
}))
vi.mock('@/composables/useAssetsReady', () => ({ READY_TIMEOUT_MS: 10, useAssetsReady: () => ref(true) }))
vi.mock('@/composables/useArtSprites', () => ({
  spriteBaker: () => ({ claim() {}, use: () => () => {}, stateOf: () => undefined }),
  whenSpritesSettled: async () => {},
}))
vi.mock('@/composables/useSectionComponents', () => ({
  useSectionComponents: () => ({
    ready: ref(true),
    componentFor: () => defineComponent({ render: () => h('i', { class: 'body' }) }),
  }),
}))
vi.mock('@/services/themeService', async (orig) => ({
  ...(await orig<object>()),
  applyTheme: () => () => {},
  resolveFonts: () => ({}),
  googleFontsUrl: () => '',
}))
vi.mock('@/services/preloadService', () => ({ criticalImages: () => [], fontFamilies: () => [] }))

import InvitationRenderer from '../InvitationRenderer.vue'

const Shell = defineComponent({
  props: ['section'],
  template: '<section class="shell"><slot /></section>',
})
async function render(page?: EventConfig['page']) {
  const w = mount(InvitationRenderer, {
    props: {
      event: { slug: 's', theme: 't', page, sections: [], music: {}, assets: {}, palette: {}, fonts: {}, extra_fonts: [] } as unknown as EventConfig,
    },
    global: {
      stubs: {
        SectionShell: Shell,
        MiniPlayer: true,
        CelebrationBurst: true,
        InvitationFooter: true,
        InvitationNotices: true,
        PageLoader: true,
      },
    },
  })
  await new Promise((r) => setTimeout(r, 80))
  return w
}

function reduceMotion(on: boolean) {
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: on && q.includes('reduce'),
    addEventListener() {},
    removeEventListener() {},
  }))
}

describe('InvitationRenderer: pétalos', () => {
  it('sin page.petals no se monta nada', async () => {
    reduceMotion(false)
    expect((await render()).find('.petals').exists()).toBe(false)
  })

  it('con page.petals monta 8 pétalos', async () => {
    reduceMotion(false)
    const w = await render({ petals: true })
    expect(w.find('.petals').exists()).toBe(true)
    expect(w.findAll('.petals__fall')).toHaveLength(8)
  })

  it('con page.petals "stars" caen estrellitas en vez de pétalos', async () => {
    reduceMotion(false)
    const w = await render({ petals: 'stars' })
    expect(w.findAll('.petals__star')).toHaveLength(8)
    expect(w.find('.petals__petal').exists()).toBe(false)
    const plain = await render({ petals: true })
    expect(plain.find('.petals__star').exists()).toBe(false)
    expect(plain.find('.petals').classes()).toEqual(['petals'])
  })

  it('con menos movimiento no pinta nada', async () => {
    reduceMotion(true)
    expect((await render({ petals: true })).find('.petals').exists()).toBe(false)
    vi.unstubAllGlobals()
  })

  it('el tema puede encender las estrellas en foto; la invitación manda', async () => {
    reduceMotion(false)
    manifest.extra = { petals: 'stars', fallingStars: ['e4.webp', 'e5.webp'] }
    const own = await render()
    const images = own.findAll('.petals__spin img')
    expect(images).toHaveLength(8)
    expect(images.slice(0, 2).map((i) => i.attributes('src'))).toEqual(['/a/e4.webp', '/a/e5.webp'])
    expect((await render({ petals: false })).find('.petals').exists()).toBe(false)
    reduceMotion(true)
    expect((await render()).find('.petals').exists()).toBe(false)
    manifest.extra = {}
    vi.unstubAllGlobals()
  })
})
