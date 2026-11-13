import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { ResolvedSection } from '@/types/event'
import FabricAmbience from '../FabricAmbience.vue'

const section = (effects: string[]) => ({ id: 's1', effects, panel: true }) as unknown as ResolvedSection

describe('FabricAmbience: envoltorios HTML que se animan', () => {
  it('cada listón es un span con su svg quieto adentro', () => {
    const w = mount(FabricAmbience, { props: { section: section(['ribbon-curls']), entered: true } })
    const curls = w.findAll('.fab-curl')
    expect(curls.length).toBeGreaterThan(0)
    for (const c of curls) {
      expect(c.element.tagName).toBe('SPAN')
      expect(c.attributes('style')).toContain('animation-duration')
      expect(c.find(':scope > svg').exists()).toBe(true)
    }
    expect(w.findAll('svg.fab-curl')).toHaveLength(0)
  })

  it('cada margarita: un envoltorio que brota y otro que se mece, con el svg adentro', () => {
    const w = mount(FabricAmbience, { props: { section: section(['daisies']), entered: true } })
    const daisies = w.findAll('.fab-daisy')
    expect(daisies.length).toBeGreaterThan(0)
    for (const d of daisies) {
      expect(d.element.tagName).toBe('SPAN')
      const sway = d.find(':scope > .fab-daisy__sway')
      expect(sway.element.tagName).toBe('SPAN')
      expect(sway.find(':scope > svg').exists()).toBe(true)
    }
    expect(w.findAll('.fab-daisy__sway')).toHaveLength(daisies.length)
    expect(w.findAll('svg.fab-daisy')).toHaveLength(0)
  })
})
