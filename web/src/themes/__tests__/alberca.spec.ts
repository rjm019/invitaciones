import { describe, expect, it } from 'vitest'
import { sectionVariants, skinVariants } from '@/components/sectionVariants'
import { beachStickers } from '@/services/effectsService'
import { listThemes, loadTheme, themeAssets } from '../index'

describe('tema alberca', () => {
  it('se registra solo y trae los detalles de toda la página', async () => {
    expect(listThemes()).toContain('alberca')
    const manifest = await loadTheme('alberca')
    expect(manifest?.label).toBe('Pool party rosa')
    expect(manifest?.blend).toBe(true)
    expect(manifest?.edges?.default).toBe('wave')
    expect(manifest?.buttons).toBe('inflatable')
  })

  it('cada diseño declarado está registrado y los dibujos de alberca existen', async () => {
    const manifest = await loadTheme('alberca')
    for (const [type, section] of Object.entries(manifest!.sections)) {
      if (!section.variant) continue
      const registered =
        !!sectionVariants[type]?.[section.variant] || !!skinVariants[type]?.includes(section.variant)
      expect(registered, `${type}:${section.variant}`).toBe(true)
    }
    const assets = themeAssets('alberca')
    for (const file of [
      'palmera.svg',
      'palmera-clara.svg',
      'flamenco-inflable.svg',
      'pelota-playa.svg',
      'escalerilla.svg',
      'dona-inflable.svg',
      'lentes-corazon.svg',
      'chancla.svg',
      'traje-bano.svg',
      'convertible.svg',
      'tabla-surf.svg',
      'sombrilla.svg',
      'sol-playa.svg',
      'concha.svg',
      'estrella-mar.svg',
      'coco-bebida.svg',
      'helado.svg',
      'patin.svg',
      'bolsa-playa.svg',
      'bata-spa.svg',
      'mascarilla-pepino.svg',
      'esmalte.svg',
      'toallas-flor.svg',
      'flor-tropical.svg',
    ]) {
      expect(assets[file], file).toBeTruthy()
    }
  })

  it('cada sección lleva una calcomanía distinta en cada esquina', () => {
    const stickers = beachStickers('galeria')
    expect(stickers.map((s) => s.corner)).toEqual(['tl', 'tr', 'bl', 'br'])
    expect(new Set(stickers.map((s) => s.name)).size).toBe(4)
    expect(beachStickers('galeria')).toEqual(stickers)
  })
})
