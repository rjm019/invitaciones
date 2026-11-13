import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import ArtSprite from '../ArtSprite.vue'
import { createSpriteBaker, provideArtSprites, type SpriteLoaders } from '@/composables/useArtSprites'

class FakeResizeObserver {
  constructor(private cb: (e: unknown[]) => void) {}
  observe() {
    this.cb([{ contentRect: { width: 390 } }])
  }
  disconnect() {}
}

function figure(loaders: SpriteLoaders, options: { enabled?: boolean } = {}) {
  const baker = createSpriteBaker(loaders)
  return mount(
    defineComponent({
      setup() {
        const root = ref<Element | null>(null)
        provideArtSprites(() => 'fig', root, 1000, ['--_bow'], {
          baker,
          density: () => 1,
          enabled: () => options.enabled ?? true,
        })
        const piece = () =>
          h(ArtSprite, { name: 'a', viewBox: '0 0 10 10', class: 'rg-piece' }, () => [
            h('path', { d: 'M0 0L5 5', class: 'wash' }),
          ])
        return () => h('div', { ref: root }, [piece(), piece()])
      },
    }),
  )
}

describe('ArtSprite', () => {
  beforeEach(() => vi.stubGlobal('ResizeObserver', FakeResizeObserver))
  afterEach(() => vi.unstubAllGlobals())

  const okLoaders = (): SpriteLoaders => ({
    rasterize: vi.fn(async () => 'blob:fake/1'),
    revoke: vi.fn(),
    idle: () => Promise.resolve(),
  })

  it('sin figura pinta el svg en línea dentro de un span, con la clase de quien lo usa', () => {
    const w = mount(ArtSprite, {
      props: { name: 'a', viewBox: '0 0 10 10' },
      attrs: { class: 'rg-piece' },
      slots: { default: '<path d="M0 0" />' },
    })
    expect(w.element.tagName).toBe('SPAN')
    expect(w.classes()).toContain('rg-piece')
    expect(w.find('svg').attributes('viewBox')).toBe('0 0 10 10')
    expect(w.find('path').exists()).toBe(true)
  })

  it('la primera instancia hornea y las dos muestran el mismo img', async () => {
    const loaders = okLoaders()
    const w = figure(loaders)
    await flushPromises()
    const imgs = w.findAll('img.art-sprite')
    expect(imgs).toHaveLength(2)
    expect(imgs.every((i) => i.attributes('src') === 'blob:fake/1')).toBe(true)
    expect(imgs[0].classes()).toContain('rg-piece')
    expect(loaders.rasterize).toHaveBeenCalledTimes(1)
    expect(w.find('svg').exists()).toBe(false)
  })

  it('el svg que se hornea lleva la pintura en línea', async () => {
    const loaders = okLoaders()
    figure(loaders)
    await flushPromises()
    const svg = (loaders.rasterize as ReturnType<typeof vi.fn>).mock.calls[0][0] as string
    expect(svg).toContain('viewBox="0 0 10 10"')
    expect(svg).toContain('<path d="M0 0L5 5"')
  })

  it('mientras se hornea, la dueña lleva su fuente oculta y la otra espera vacía', async () => {
    const w = figure({ ...okLoaders(), rasterize: () => new Promise(() => undefined) })
    await nextTick()
    const spans = w.findAll('span.art-sprite')
    expect(spans).toHaveLength(2)
    expect(spans[0].classes()).toContain('art-sprite--source')
    expect(spans[0].find('svg').exists()).toBe(true)
    expect(spans[1].find('svg').exists()).toBe(false)
  })

  it('si hornear falla, todas quedan en línea', async () => {
    const w = figure({ ...okLoaders(), rasterize: vi.fn().mockRejectedValue(new Error('x')) })
    await flushPromises()
    expect(w.findAll('img')).toHaveLength(0)
    expect(w.findAll('span.art-sprite svg')).toHaveLength(2)
    expect(w.find('.art-sprite--source').exists()).toBe(false)
  })

  it('con las estampas apagadas todo queda en línea y no se hornea nada', async () => {
    const loaders = okLoaders()
    const w = figure(loaders, { enabled: false })
    await flushPromises()
    expect(w.findAll('span.art-sprite svg')).toHaveLength(2)
    expect(loaders.rasterize).not.toHaveBeenCalled()
  })
})
