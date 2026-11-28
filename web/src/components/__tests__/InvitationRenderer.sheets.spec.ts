import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import type { EventConfig } from '@/types/event'

const list = [
  { id: 'hero', type: 'hero', slot: 'full', sheet_group: 'p' },
  { id: 'a', type: 'x', slot: 'full', sheet_group: 'p' },
  { id: 'b', type: 'x', slot: 'half' },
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
  template: '<section class="shell" :data-id="section.id"><slot /></section>',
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

describe('InvitationRenderer y pliegos', () => {
  it('sin sheets, las secciones son hijas directas de la rejilla, como siempre', async () => {
    const w = await render()
    expect(w.find('.sheet-wrap').exists()).toBe(false)
    const kids = w.findAll('main.invitation__grid > *')
    expect(kids.map((k) => k.classes())).toEqual([
      ['shell', 'invitation__slot--full'],
      ['shell', 'invitation__slot--full'],
      ['shell', 'invitation__slot--half'],
    ])
  })

  it('con sheets, agrupa las seguidas en un pliego y deja suelta la otra', async () => {
    const w = await render({ sheets: [{ id: 'p', shape: 'troquel' }] })
    const kids = w.findAll('main.invitation__grid > *')
    expect(kids).toHaveLength(2)
    expect(kids[0].classes()).toContain('sheet-wrap')
    expect(kids[0].findAll('.shell')).toHaveLength(2)
    expect(kids[1].classes()).toContain('shell')
  })
})
