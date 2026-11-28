import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import type { EventConfig } from '@/types/event'

const list = [
  { id: 'hero', type: 'hero', slot: 'full' },
  { id: 'a', type: 'x', slot: 'full' },
]
vi.mock('@/themes', () => ({
  loadTheme: async () => ({ id: 't', fonts: {}, panels: [], edges: [] }),
  themeAssets: () => ({}),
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

  it('con menos movimiento no pinta nada', async () => {
    reduceMotion(true)
    expect((await render({ petals: true })).find('.petals').exists()).toBe(false)
    vi.unstubAllGlobals()
  })
})
