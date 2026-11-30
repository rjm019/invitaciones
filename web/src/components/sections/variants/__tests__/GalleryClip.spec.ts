import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h } from 'vue'
import { sectionVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import PhotoViewer from '@/components/ui/PhotoViewer.vue'
import GalleryClip from '../GalleryClip.vue'

const EVENT = {}

function render(section: Record<string, unknown> = {}, files: Record<string, string> = {}) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => EVENT as unknown as EventConfig),
          resolveAsset: computed(() => (name?: string | null) => files[name ?? ''] ?? null),
        })
        return () =>
          h(GalleryClip, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
  )
}

describe('galería de polaroids con clip', () => {
  const photos = [
    { photo: 'a.webp', caption: 'Uno' },
    { photo: 'b.webp', caption: '' },
  ]
  const files = { 'a.webp': '/m/a.webp', 'b.webp': '/m/b.webp', 'clip.svg': '/a/clip.svg' }

  it('es una variante de la galería', () => {
    expect(sectionVariants.gallery!.clip).toBeTypeOf('function')
  })

  it('una polaroid con clip por foto, pie, flechas y puntos', () => {
    const w = render({ photos }, files)
    expect(w.findAll('.gc__polaroid')).toHaveLength(2)
    expect(w.findAll('.gc__clip')).toHaveLength(2)
    expect(w.findAll('.gc__img')[0]!.attributes('loading')).toBe('lazy')
    expect(w.findAll('[data-text="caption"]')).toHaveLength(1)
    expect(w.findAll('.gc__dot')).toHaveLength(2)
    expect(w.findAll('.gc__arrow')[0]!.attributes('disabled')).toBeDefined()
  })

  it('al tocar una foto se abre el visor', async () => {
    const w = render({ photos }, files)
    await w.findAll('.gc__open')[1]!.trigger('click')
    expect(w.findComponent(PhotoViewer).props('index')).toBe(1)
    w.unmount()
  })
})
