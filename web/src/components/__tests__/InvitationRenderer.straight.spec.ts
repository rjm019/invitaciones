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
      event: { slug: 's', theme: 't', page, sections: [], music: {}, assets: { 'ramita.svg': 'http://api/media/x/ramita.svg' }, palette: {}, fonts: {}, extra_fonts: [] } as unknown as EventConfig,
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

describe('InvitationRenderer: todo derecho y ramita', () => {
  it('sin las opciones, .invitation no lleva data-straight, data-sprig ni --sprig-image', async () => {
    const el = (await render()).find('.invitation')
    expect(el.attributes('data-straight')).toBeUndefined()
    expect(el.attributes('data-sprig')).toBeUndefined()
    expect(el.attributes('style') ?? '').not.toContain('--sprig-image')
  })

  it('straight pone data-straight', async () => {
    const el = (await render({ straight: true })).find('.invitation')
    expect(el.attributes('data-straight')).toBe('')
  })

  it('sprig none pone data-sprig="none"', async () => {
    const el = (await render({ sprig: 'none' })).find('.invitation')
    expect(el.attributes('data-sprig')).toBe('none')
  })

  it('sprig con imagen pone --sprig-image con su URL', async () => {
    const el = (await render({ sprig: 'ramita.svg' })).find('.invitation')
    expect(el.attributes('data-sprig')).toBeUndefined()
    expect(el.attributes('style')).toContain('--sprig-image: url("http://api/media/x/ramita.svg")')
  })
})
