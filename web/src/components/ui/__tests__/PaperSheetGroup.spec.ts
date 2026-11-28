import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PaperSheetGroup from '../PaperSheetGroup.vue'

const sections = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
function render(sheet = {}, order = 0) {
  return mount(PaperSheetGroup, {
    props: { sheet: { id: 'p', tilt: -0.8, ...sheet }, sections, order },
    slots: { default: `<template #default="{ section }"><p class="s">{{ section.id }}</p></template>` },
  })
}

afterEach(() => vi.unstubAllGlobals())

describe('PaperSheetGroup', () => {
  it('pinta forma, tono, giro, ancho y capa', () => {
    const w = render({ shape: 'envelope', tone: 'rose', width: 90 }, 2)
    const sheet = w.find('.sheet')
    expect(sheet.attributes('data-shape')).toBe('envelope')
    expect(sheet.attributes('data-tone')).toBe('rose')
    expect(sheet.attributes('style')).toContain('--sheet-tilt: -0.8deg')
    expect(sheet.attributes('style')).toContain('width: 90%')
    expect(w.find('.sheet-wrap').attributes('style')).toContain('z-index: 3')
  })

  it('pone un divisor entre secciones, no antes de la primera', () => {
    const w = render({ divider: 'rule' })
    expect(w.findAll('.s')).toHaveLength(3)
    const dividers = w.findAll('.sheet__divider')
    expect(dividers).toHaveLength(2)
    expect(dividers[0].attributes('data-divider')).toBe('rule')
  })

  it('divisor ninguno no pinta nada y el de ramita es el de por defecto', () => {
    expect(render({ divider: 'none' }).findAll('.sheet__divider')).toHaveLength(0)
    expect(render().find('.sheet__divider').attributes('data-divider')).toBe('sprig')
  })

  it('entra al llegar con IntersectionObserver y lo limpia', async () => {
    let cb: IntersectionObserverCallback = () => {}
    const disconnect = vi.fn()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(c: IntersectionObserverCallback) {
          cb = c
        }
        observe() {}
        disconnect = disconnect
      },
    )
    const w = render()
    await w.vm.$nextTick()
    expect(w.find('.sheet').classes()).toContain('is-pending')
    cb([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
    await w.vm.$nextTick()
    expect(w.find('.sheet').classes()).not.toContain('is-pending')
    w.unmount()
    expect(disconnect).toHaveBeenCalled()
  })

  it('con menos movimiento queda en su lugar', async () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }))
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
    const w = render()
    await w.vm.$nextTick()
    expect(w.find('.sheet').classes()).not.toContain('is-pending')
  })
})

describe('PaperSheetGroup marco', () => {
  it('sin frame no hay capa; con peonias o imagen sí, con su URL', () => {
    const none = render()
    expect(none.find('.sheet__frame').exists()).toBe(false)
    expect(none.find('.sheet').attributes('data-framed')).toBeUndefined()
    const p = render({ frame: 'peonias' })
    expect(p.find('.sheet__frame').exists()).toBe(true)
    expect(p.find('.sheet').attributes('style')).toContain('--frame-src')
    expect(p.find('.sheet').attributes('style')).toContain('peonias-marco')
    const img = render({ frame: '/media/x/m.webp' })
    expect(img.find('.sheet').attributes('style')).toContain('/media/x/m.webp')
  })
})
