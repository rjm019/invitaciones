import { describe, expect, it } from 'vitest'
import { sectionVariants } from '@/components/sectionVariants'
import { listThemes, loadTheme, themeAssets } from '../index'

describe('tema rodeo', () => {
  it('se registra solo y trae los detalles propios de toda la página', async () => {
    expect(listThemes()).toContain('rodeo')
    const manifest = await loadTheme('rodeo')
    expect(manifest?.label).toBe('Rodeo rosa')
    expect(manifest?.pattern).toBe('gingham')
    expect(manifest?.sectionPattern).toBe('gingham-top')
    expect(manifest?.buttons).toBe('leather')
    expect(manifest?.panels).toEqual([{ color: 'paper' }])
  })

  it('cada diseño declarado está registrado y sus dibujos existen', async () => {
    const manifest = await loadTheme('rodeo')
    const assets = themeAssets('rodeo')
    for (const [type, section] of Object.entries(manifest!.sections)) {
      if (section.variant && section.variant !== 'clasica') {
        expect(sectionVariants[type]?.[section.variant], `${type}:${section.variant}`).toBeTypeOf(
          'function',
        )
      }
    }
    for (const file of [
      'sombrero-rosa.svg',
      'bota-vaquera.svg',
      'herradura-rosa.svg',
      'lazo-rosa.svg',
      'estrella-sheriff.svg',
    ]) {
      expect(assets[file], file).toBeTruthy()
    }
  })

  it('cada sección con panel entra, escribe su título y brilla igual que las demás', async () => {
    const manifest = await loadTheme('rodeo')
    const entrances = ['reveal-zoom', 'reveal-slide', 'reveal-tilt', 'cascade']
    for (const [type, section] of Object.entries(manifest!.sections)) {
      if (section.panel === false) continue
      const list = section.effects ?? []
      expect(list.some((e) => entrances.includes(e)), type).toBe(true)
      expect(list, type).toContain('shine')
    }
  })
})
