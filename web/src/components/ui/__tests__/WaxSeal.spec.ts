import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import WaxSeal from '../WaxSeal.vue'

vi.mock('@/composables/useMonogram', async () => {
  const { computed } = await import('vue')
  return { useMonogram: () => computed(() => ['B']) }
})

describe('lacre', () => {
  it('con una foto reemplaza al dibujo y respeta su tamaño', () => {
    const w = mount(WaxSeal, { props: { image: '/a/lacre.webp', size: '4rem' } })
    const img = w.find('img.seal--photo')
    expect(img.attributes('src')).toBe('/a/lacre.webp')
    expect(img.attributes('style')).toContain('width: 4rem')
    expect(img.attributes('aria-hidden')).toBe('true')
    expect(w.find('svg').exists()).toBe(false)
  })

  it('sin foto es el de siempre', () => {
    const w = mount(WaxSeal)
    expect(w.find('svg.seal--gold').exists()).toBe(true)
    expect(w.find('img').exists()).toBe(false)
  })
})
