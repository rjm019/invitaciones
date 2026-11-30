import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { sectionVariants, skinVariants } from '@/components/sectionVariants'
import { resolveSections } from '@/services/sectionService'
import type { SectionConfig } from '@/types/event'
import { listThemes, loadTheme, themeAssets } from '../index'

// Vitest no devuelve el CSS por `?raw`: se lee el archivo tal cual.
const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')
const themeCss = read('src/themes/vino/theme.css')
const options = read('src/effects/options.css')
const skins = read('src/components/sections/variants/skins.css')

describe('tema vino', () => {
  it('se registra solo y los adornos compartidos existen', async () => {
    expect(listThemes()).toContain('vino')
    expect((await loadTheme('vino'))?.label).toBe('Vino')
    for (const file of ['clip.svg', 'estrella.svg', 'forro-estrellas.svg', 'papel-algodon.webp', 'tiara-oro.webp', 'estuche-regalo.webp']) {
      expect(themeAssets('vino')[file], file).toBeTruthy()
    }
    expect(themeAssets('vino')['luna-oro.svg']).toBeUndefined()
  })

  it('pide boletos perforados, botones finos y paneles de papel', async () => {
    const manifest = await loadTheme('vino')
    expect(manifest?.card).toBe('perforado')
    expect(manifest?.buttons).toBe('fine')
    expect(manifest?.panels).toEqual([{ color: 'paper' }])
    expect(manifest?.fonts.script.family).toBe('Pinyon Script')
    expect(manifest?.fonts.serif.family).toBe('Cormorant Garamond')
  })

  it('pide sus diseños sin panel y la imagen de WhatsApp de papelería', async () => {
    const manifest = (await loadTheme('vino'))!
    expect(manifest.shareCard).toBe('papeleria')
    for (const [type, variant] of [
      ['music-player', 'saxofon'],
      ['blessing', 'corona'],
      ['save-the-date', 'sobre-celeste'],
      ['location', 'boleto'],
      ['itinerary', 'constelacion'],
      ['dress-code', 'nota-clip'],
      ['countdown', 'lacres'],
      ['photo-arch', 'marco-oro'],
      ['gallery', 'clip'],
      ['gifts', 'estuche'],
      ['closing', 'sobre-marfil'],
      ['hotels', 'perforado'],
      ['dedications', 'carta'],
    ]) {
      expect(manifest.sections[type!], type).toMatchObject({ variant, panel: false })
      const registered =
        !!sectionVariants[type!]?.[variant!] || !!skinVariants[type!]?.includes(variant!)
      expect(registered, type).toBe(true)
    }
  })

  it('confirmación y lluvia de sobres son boletos con panel', async () => {
    const manifest = (await loadTheme('vino'))!
    expect(manifest.sections.rsvp).toMatchObject({ variant: 'perforado' })
    expect(manifest.sections['envelope-rain']).toMatchObject({ variant: 'perforado' })
    expect(manifest.sections.rsvp?.panel).toBeUndefined()
  })

  it('las piezas son fotos puestas en ranuras y todas existen', async () => {
    const manifest = (await loadTheme('vino'))!
    const files = Object.values(manifest.sections).flatMap((s) => Object.values(s.decor ?? {}))
    expect(files.length).toBeGreaterThan(20)
    for (const file of [...files, ...manifest.fallingStars!]) {
      expect(themeAssets('vino')[file], file).toBeTruthy()
    }
    expect(manifest.sections['hero-envelope']).toMatchObject({ photo_card: true })
    expect(themeCss).toContain('papel-grabado.webp')
    expect(themeCss).toContain('lacre-oro-pausa.webp')
  })

  it('caen estrellas sin que la invitación las pida y no hay lunas', async () => {
    const manifest = (await loadTheme('vino'))!
    expect(manifest.petals).toBe('stars')
    expect(manifest.fallingStars).toEqual(['estrella-oro.webp', 'estrella5-oro.webp'])
    expect(manifest.sections.weather).toMatchObject({ no_moon: true })
    expect(JSON.stringify(manifest)).not.toMatch(/luna/)
    const [weather] = resolveSections(
      { sections: [{ type: 'weather' } as SectionConfig] },
      manifest,
      (f) => f ?? null,
    )
    expect(weather!.no_moon).toBe(true)
  })

  it('quita la ramita y pone un lacre quieto como mini reproductor', () => {
    expect(themeCss).toMatch(/\.invitation \{\s*--sprig-image: none;/)
    expect(themeCss).toMatch(/\.mini-player::after \{\s*display: none;/)
  })

  it('reparte los efectos de movimiento por sección', async () => {
    const manifest = (await loadTheme('vino'))!
    const effects = (type: string) => manifest.sections[type]?.effects ?? []
    for (const type of ['hero-envelope', 'itinerary', 'countdown', 'closing']) {
      expect(effects(type), type).toContain('shooting-stars')
    }
    expect(effects('hero-envelope')).toContain('star-burst')
    expect(effects('closing')).toEqual(expect.arrayContaining(['star-burst', 'ken-burns', 'gold-leaf']))
    expect(effects('location')).toContain('slide-alternate')
    expect(effects('gallery')).toContain('drop-in')
    expect(effects('itinerary')).toContain('star-pop')
    expect(effects('save-the-date')).toEqual(expect.arrayContaining(['float', 'gold-leaf']))
  })

  it('no lleva rosas ni moños', async () => {
    const manifest = (await loadTheme('vino'))!
    const pieces = Object.values(manifest.sections).flatMap((s) => [
      s.variant ?? '',
      ...Object.keys(s.decor ?? {}),
      ...Object.values(s.decor ?? {}),
    ])
    for (const piece of pieces) expect(piece).not.toMatch(/rosa|moño|mono|lazo|^bow|^rose/)
  })

  it('el itinerario se llena al bajar', async () => {
    const manifest = (await loadTheme('vino'))!
    expect(manifest.sections.itinerary?.effects).toContain('timeline-fill')
  })

  it('la paleta es borgoña, marfil y oro, con la textura de algodón de fondo', () => {
    for (const color of ['#5a0f1b', '#7a1626', '#f6efe3', '#fbf6ec', '#b8924a', '#e2c98a', '#f1e3cf']) {
      expect(themeCss, color).toContain(color)
    }
    expect(themeCss).toContain('papel-algodon.webp')
    expect(themeCss).toContain('soft-light')
  })

  it('la portada es el sobre con forro con sus opciones; la sección puede cambiarlas', async () => {
    const manifest = (await loadTheme('vino'))!
    const event = (sections: SectionConfig[]) => ({ sections })
    const hero = { type: 'hero-envelope' } as SectionConfig
    const [own] = resolveSections(event([hero]), manifest, (f) => f ?? null)
    expect(own).toMatchObject({
      variant: 'sobre-forro',
      panel: false,
      stitching: 'dots',
      ornaments: 'celestial',
      lining_pattern: 'stars',
      heading: 'above',
      photo_card: true,
      full_photo: true,
    })
    const [changed] = resolveSections(
      event([
        { ...hero, stitching: 'none', ornaments: 'none', lining_pattern: 'toile', heading: 'none' },
      ]),
      manifest,
      (f) => f ?? null,
    )
    expect(changed).toMatchObject({
      stitching: 'none',
      ornaments: 'none',
      lining_pattern: 'toile',
      heading: 'none',
    })
  })
})

describe('tarjeta perforada (options.css y pieles)', () => {
  const start = options.indexOf('Boleto de papel (tarjeta="perforado"')
  const block = options.slice(start, options.indexOf('Tarjeta troquelada'))

  it('la regla pide la página, la sección, .paper-card y los pliegos', () => {
    for (const selector of [
      ".invitation[data-card='perforado'] .section--panel:not([data-card])",
      ".invitation .section--panel[data-card='perforado']",
      ".invitation[data-card='perforado'] .paper-card",
      ".sheet[data-shape='perforado']",
    ]) {
      expect(block, selector).toContain(selector)
    }
  })

  it('es una máscara quieta de tamaño fijo con su filete de oro', () => {
    expect(start).toBeGreaterThan(0)
    expect(block).toContain('mask-composite: intersect')
    expect(block).toContain('round no-repeat')
    expect(block).toContain('--perforation-line, var(--color-oro')
    expect(block).not.toMatch(/animation|transition/)
  })

  it('las pieles `perforado` la piden por su cuenta', () => {
    for (const selector of [
      '.section--hotels--perforado .hotels__card',
      '.section--rsvp--perforado.section--panel:not([data-card])',
      '.section--envelope-rain--perforado.section--panel:not([data-card])',
    ]) {
      expect(block.split(selector).length, selector).toBe(5)
      expect(skins).toContain(selector.split(/[ .]section--panel| /)[0]!)
    }
  })

  it('clima, playlist y hospedaje toman la misma piel que con troquel', () => {
    const count = (card: string) => skins.split(`[data-card='${card}']`).length
    expect(count('perforado')).toBe(count('troquel'))
  })
})
