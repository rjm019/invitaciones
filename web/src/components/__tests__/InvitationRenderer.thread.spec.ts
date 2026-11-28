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
        DeadlineNotice: true,
        PageLoader: true,
      },
    },
  })
  await new Promise((r) => setTimeout(r, 50))
  return w
}

describe('InvitationRenderer y el hilo conductor', () => {
  it('sin thread, la rejilla queda como siempre', async () => {
    const w = await render()
    expect(w.find('[data-ribbon-thread]').exists()).toBe(false)
    expect(w.find('main.invitation__grid').classes()).toEqual(['invitation__grid'])
    expect(w.findAll('main.invitation__grid > *')).toHaveLength(2)
  })

  it('con thread ribbon, monta la capa dentro de la rejilla', async () => {
    const w = await render({ thread: 'ribbon' })
    expect(w.find('main.invitation__grid > [data-ribbon-thread]').exists()).toBe(true)
    expect(w.find('main.invitation__grid').classes()).toContain('invitation__grid--thread')
  })
})
