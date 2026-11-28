import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { skinVariants } from '@/components/sectionVariants'
import { listThemes, loadTheme, themeAssets } from '../index'

// Vitest no devuelve el CSS por `?raw`: se lee el archivo tal cual.
const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')
const skins = read('src/components/sections/variants/skins.css')
const options = read('src/effects/options.css')
const themeCss = read('src/themes/seda/theme.css')

describe('tema seda', () => {
  it('se registra solo y su fondo de satén existe', async () => {
    expect(listThemes()).toContain('seda')
    const manifest = await loadTheme('seda')
    expect(manifest?.label).toBe('Seda')
    expect(manifest?.page?.image).toBe('satin.svg')
    expect(themeAssets('seda')['satin.svg']).toBeTruthy()
    expect(themeAssets('seda')['gypsophila.svg']).toBeTruthy()
  })

  it('pide la tarjeta de barba y los botones de píldora', async () => {
    const manifest = await loadTheme('seda')
    expect(manifest?.card).toBe('deckle')
    expect(manifest?.buttons).toBe('solid')
    expect(manifest?.panels).toEqual([{ color: 'paper' }])
  })

  it('usa didona, caligrafía y versalitas con tracking', async () => {
    const manifest = await loadTheme('seda')
    expect(manifest?.fonts.serif.family).toBe('Playfair Display')
    expect(manifest?.fonts.script.family).toBe('Pinyon Script')
    expect(manifest?.fonts.caps.family).toBe('Jost')
  })

  it('la paleta es la del satén rosa con tinta ciruela', () => {
    for (const color of ['#c98fa6', '#e9c6d6', '#f4dde8', '#6e2e48']) {
      expect(themeCss.toLowerCase(), color).toContain(color)
    }
  })

  it('la confirmación lleva la piel deckle, registrada y con su regla', async () => {
    const manifest = await loadTheme('seda')
    expect(manifest?.sections.rsvp.variant).toBe('deckle')
    expect(skinVariants.rsvp).toContain('deckle')
    expect(skins).toContain('.section--rsvp--deckle')
    expect(skins).toContain('gypsophila.svg')
    expect(skins).toContain("content: 'NOMBRE'")
  })

  it('la píldora de música se encoge solo con transform y opacity, y se quita con menos movimiento', () => {
    expect(themeCss).toContain('seda-pill-fold')
    const keyframes = themeCss.slice(themeCss.indexOf('@keyframes seda-pill-fold'))
    expect(keyframes.slice(0, keyframes.indexOf('@media'))).toMatch(/opacity[\s\S]*transform/)
    expect(themeCss).toContain('--motion-scale')
    expect(themeCss).toContain('prefers-reduced-motion: reduce')
  })

  it('la portada y la capa no llevan tarjeta; las demás secciones sí', async () => {
    const manifest = await loadTheme('seda')
    expect(manifest?.sections['hero-envelope'].panel).toBe(false)
    expect(manifest?.sections.layer.panel).toBe(false)
    expect(manifest?.sections.itinerary.panel).toBeUndefined()
  })
})

describe('lacre de seda', () => {
  it('es oro rosa con letras de imprenta (no ciruela)', () => {
    expect(themeCss).toContain('--seal-gold: #c9a08e')
    expect(themeCss).toContain('--seal-tone: gold')
    expect(themeCss).toContain('--seal-serif: 1')
    expect(themeCss).not.toContain('--seal-burgundy')
  })
})

describe('opción de tarjeta deckle (options.css)', () => {
  it('la regla pide la tarjeta de la página, de la sección y la piel; "ninguna" la quita', () => {
    expect(options).toContain(".invitation[data-card='deckle'] .section--panel:not([data-card])")
    expect(options).toContain(".invitation .section--panel[data-card='deckle']")
    expect(options).toContain('.section--rsvp--deckle.section--panel:not([data-card=\'none\'])')
  })

  it('es una máscara estática de cuatro orillas (sin animación)', () => {
    const start = options.indexOf('--deckle-top')
    const block = options.slice(start, options.indexOf('Filete (filete='))
    for (const side of ['top', 'bottom', 'left', 'right']) {
      expect(block, side).toContain(`--deckle-${side}: url("data:image/svg+xml`)
    }
    expect(block).toContain('mask: var(--deckle-mask)')
    // las esquinas se redondean con el recorte: ya no queda el cuadrito de las tiras
    expect(block).toContain('clip-path: inset(0 round calc(var(--deckle-e)')
    expect(block).not.toMatch(/animation|transition/)
  })
})

describe('tarjeta troquel y estampado toile (options.css)', () => {
  const start = options.indexOf('Tarjeta troquelada')
  const block = options.slice(start, options.indexOf('Filete (filete='))

  it('la regla pide la tarjeta de la página, de la sección y la pieza .paper-card', () => {
    expect(block).toContain(".invitation[data-card='troquel'] .section--panel:not([data-card])")
    expect(block).toContain(".invitation .section--panel[data-card='troquel']")
    expect(block).toContain(".invitation[data-card='troquel'] .paper-card")
  })

  it('son cuatro esquinas fijas con máscara, la orilla de color y ninguna animación', () => {
    expect(block).toContain('--troquel-rim-color, var(--color-primary-soft)')
    expect(block).toContain('--troquel-rim, 0.55rem')
    expect(block.match(/troquel-(tl|tr|bl|br)\.svg/g)).toHaveLength(16)
    expect(block).not.toContain('radial-gradient')
    expect(block).not.toMatch(/animation|transition/)
  })

  it('.paper-card es deckle por defecto y el alias .paper-deckle se conserva', () => {
    const deckle = options.slice(options.indexOf(':is(\n    .invitation[data-card=\'deckle\']'), options.indexOf('--deckle-top'))
    expect(deckle).toContain('.paper-card,')
    expect(deckle).toContain('.paper-deckle')
  })

  it('toile es un estampado con su dibujo compartido', () => {
    expect(options).toContain(".section[data-pattern='toile']")
    expect(options).toContain('themes/_shared/assets/toile-rosas.svg')
    const svg = read('src/themes/_shared/assets/toile-rosas.svg')
    expect(svg).toContain('stroke="#000"')
    expect(svg).toContain('viewBox="0 0 360 360"')
  })
})
