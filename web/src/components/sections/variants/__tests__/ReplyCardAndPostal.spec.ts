import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { ResolvedSection } from '@/types/event'
import DedicationsSection from '../../DedicationsSection.vue'
import RsvpReplyCard from '../RsvpReplyCard.vue'

function section(decor: Record<string, string | null>) {
  return { decor, effects: [], text: {}, data: {} } as unknown as ResolvedSection
}

describe('tarjeta de respuesta y postal con imagen propia', () => {
  const stubs = { RsvpSection: true, WaxSeal: { template: '<i class="seal" />' } }

  it('la tarjeta pone la foto del lacre si viene decor.seal', () => {
    const w = mount(RsvpReplyCard, {
      props: { section: section({ seal: '/lacre.webp' }) },
      global: { stubs },
    })
    expect(w.find('img.rr__seal-img').attributes('src')).toBe('/lacre.webp')
    expect(w.find('i.seal').exists()).toBe(false)
  })

  it('la tarjeta conserva el lacre dibujado sin decor.seal', () => {
    const w = mount(RsvpReplyCard, { props: { section: section({}) }, global: { stubs } })
    expect(w.find('img.rr__seal-img').exists()).toBe(false)
    expect(w.find('i.seal').exists()).toBe(true)
  })

  it('la dedicatoria pasa la estampilla por --postal-stamp y data-stamp', () => {
    const w = mount(DedicationsSection, { props: { section: section({ stamp: '/s.webp' }) } })
    expect(w.find('.dedication').attributes('style')).toContain('--postal-stamp')
    expect(w.find('.dedication').attributes('data-stamp')).toBeDefined()
  })

  it('sin estampilla, la dedicatoria queda como siempre', () => {
    const w = mount(DedicationsSection, { props: { section: section({}) } })
    expect(w.find('.dedication').attributes('style')).toBeUndefined()
    expect(w.find('.dedication').attributes('data-stamp')).toBeUndefined()
  })
})
