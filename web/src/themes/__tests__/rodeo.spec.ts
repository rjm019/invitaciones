import { describe, expect, it } from 'vitest'
import { sectionVariants } from '@/components/sectionVariants'
import { listThemes, loadTheme, themeAssets } from '../index'

describe('tema rodeo', () => {
  it('se registra solo y trae los detalles propios de toda la página', async () => {
    expect(listThemes()).toContain('rodeo')
    const manifest = await loadTheme('rodeo')
    expect(manifest?.label).toBe('Rodeo rosa')
    // Página marfil lisa y secciones en franjas: vichy rosa en la portada (el sobre siempre
    // sobre vichy), la fecha, el itinerario y las fotos; lisas las demás.
    expect(manifest?.pattern).toBeUndefined()
    expect(manifest?.blend).toBe(true)
    const gingham = Object.entries(manifest?.sections ?? {})
      .filter(([, d]) => d.pattern === 'gingham')
      .map(([type]) => type)
    expect(gingham).toEqual(['hero-envelope', 'save-the-date', 'itinerary', 'gallery'])
    expect(manifest?.sectionPattern).toBe('gingham-top')
    expect(manifest?.buttons).toBe('leather')
    expect(manifest?.panels).toEqual([{ color: 'paper' }])
    expect(manifest?.fillet).toBe('stitch')
    expect(manifest?.petals).toBe('stars')
    expect(manifest?.fallingStars?.length).toBeGreaterThanOrEqual(4)
  })

  it('reparte los efectos de rodeo: banderines, caballito, dibujos, globos y estallido', async () => {
    const manifest = await loadTheme('rodeo')
    const effects = (type: string) => manifest!.sections[type]?.effects ?? []
    expect(effects('hero-envelope')).toEqual(['pennants', 'star-burst', 'shine'])
    expect(effects('location')).toContain('rocking-horse')
    expect(effects('itinerary')).toContain('rodeo-strip')
    expect(effects('music-player')).toContain('rodeo-icons')
    expect(effects('gallery')).toContain('balloons')
    const all = new Set(Object.values(manifest!.sections).flatMap((s) => s.effects ?? []))
    for (const e of ['pennants', 'rocking-horse', 'rodeo-icons', 'rodeo-strip']) {
      expect(all.has(e as never), e).toBe(true)
    }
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
      'caballito-mecedor.svg',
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
