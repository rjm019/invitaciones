import { describe, expect, it } from 'vitest'
import { sectionVariants } from '@/components/sectionVariants'
import { listThemes, loadTheme } from '../index'

describe('tema miami', () => {
  it('se registra solo y trae sus detalles de página', async () => {
    expect(listThemes()).toContain('miami')
    const manifest = await loadTheme('miami')
    expect(manifest?.label).toBe('Miami rosa')
    expect(manifest?.card).toBe('deckle')
    expect(manifest?.shareCard).toBe('papeleria')
    expect(manifest?.buttons).toBe('solid')
    expect(manifest?.blend).toBe(true)
    expect(manifest?.edges?.default).toBe('wave')
    expect(manifest?.petals).toBe(false)
    expect(manifest?.confetti?.count).toBeGreaterThan(0)
    expect(manifest?.fonts.serif.family).toBe('Cormorant Garamond')
    expect(manifest?.fonts.script.family).toBe('Pinyon Script')
    expect(manifest?.fonts.caps.family).toBe('Jost')
  })

  it('usa los mismos diseños que seda salvo la portada, la fecha, la cuenta y el cierre', async () => {
    const miami = await loadTheme('miami')
    const seda = await loadTheme('seda')
    const variants = (m: typeof miami) =>
      Object.fromEntries(Object.entries(m!.sections).map(([t, s]) => [t, s.variant]))
    expect(variants(miami)).toEqual({
      ...variants(seda),
      'hero-envelope': 'sobre-forro',
      'save-the-date': 'bola-espejos',
      countdown: 'arco',
      closing: 'retrato',
    })
  })

  it('cada diseño declarado está registrado', async () => {
    const manifest = await loadTheme('miami')
    for (const [type, section] of Object.entries(manifest!.sections)) {
      if (section.variant && section.variant !== 'clasica' && section.variant !== 'deckle') {
        expect(sectionVariants[type]?.[section.variant], `${type}:${section.variant}`).toBeTypeOf(
          'function',
        )
      }
    }
  })

  it('reparte la escarcha y las palmeras', async () => {
    const manifest = await loadTheme('miami')
    const effects = (type: string) => manifest!.sections[type]?.effects ?? []
    for (const type of ['save-the-date', 'countdown', 'itinerary', 'rsvp']) {
      expect(effects(type), type).toContain('glitter')
    }
    expect(effects('location')).toContain('palm-trees')
    // El cierre va limpio: ni brillantina ni reflejos de disco.
    expect(effects('closing')).not.toContain('glitter')
    expect(effects('closing')).not.toContain('disco-lights')
  })
})
