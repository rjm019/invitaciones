import { describe, expect, it, vi } from 'vitest'
import {
  SpriteCache,
  pixelSize,
  pixelsPerUnit,
  serializeSprite,
  spriteKey,
  svgDataUrl,
  viewBoxSize,
} from '../artSpriteService'

function svgFrom(markup: string): Element {
  const host = document.createElement('div')
  host.innerHTML = markup
  return host.firstElementChild!
}

describe('serializeSprite', () => {
  const source = svgFrom(
    `<svg viewBox="10 20 30 40"><defs><filter id="f1"><feTurbulence/></filter></defs>` +
      `<g filter="url(#f1)" class="x" data-text="a"><path class="wash" d="M0 0L5 5"/><circle cx="1" cy="2" r="3"/></g></svg>`,
  )
  const readStyle = (el: Element): Record<string, string> =>
    el.classList.contains('wash')
      ? { fill: 'rgb(212, 138, 154)', 'fill-opacity': '0.55', stroke: 'none', opacity: '1' }
      : { fill: 'rgb(0, 0, 0)', stroke: 'rgb(1, 2, 3)', 'stroke-width': '1.4px' }

  it('arma un svg independiente con viewBox, tamaño y pintura en línea', () => {
    const out = serializeSprite(source, { width: 90, height: 120 }, readStyle, () => '<filter id="f1"/>')
    expect(out).toContain('width="90" height="120" viewBox="10 20 30 40"')
    expect(out).toContain('<path d="M0 0L5 5" fill="rgb(212, 138, 154)" fill-opacity="0.55"></path>')
    expect(out).toContain('<circle cx="1" cy="2" r="3" stroke="rgb(1, 2, 3)" stroke-width="1.4px"></circle>')
  })

  it('no copia clases, estilos ni data-*, y lleva en defs lo que cita con url(#id)', () => {
    const out = serializeSprite(source, { width: 1, height: 1 }, readStyle, (id) => `<filter id="${id}"/>`)
    expect(out).not.toContain('class=')
    expect(out).not.toContain('data-text')
    expect(out).toContain('<defs><filter id="f1"/></defs>')
    expect(out).toContain('<g filter="url(#f1)">')
  })

  it('escapa los valores de los atributos', () => {
    const el = svgFrom('<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>')
    const out = serializeSprite(el, { width: 1, height: 1 }, () => ({ fill: 'a"b&c' }), () => null)
    expect(out).toContain('fill="a&quot;b&amp;c"')
  })
})

describe('medidas y claves', () => {
  it('pixeles por unidad: ancho × densidad (tope 3) en pasos de 1/8', () => {
    expect(pixelsPerUnit(390, 1000, 3)).toBe(1.25)
    expect(pixelsPerUnit(390, 1000, 5)).toBe(1.25)
    expect(pixelsPerUnit(704, 1000, 1)).toBe(0.75)
    expect(pixelsPerUnit(0, 1000, 2)).toBe(0)
  })

  it('tamaño de la imagen y medidas del viewBox', () => {
    expect(pixelSize(14, 14, 1.25)).toEqual({ width: 18, height: 18 })
    expect(pixelSize(0, 0, 1)).toEqual({ width: 1, height: 1 })
    expect(viewBoxSize('98 33 14.5 20')).toEqual({ w: 14.5, h: 20 })
  })

  it('la clave cambia con la figura, la pieza, la paleta y los pixeles', () => {
    const base = spriteKey('garland-md', 'leaf-1', 'rosa', 1.25)
    expect(spriteKey('garland-lg', 'leaf-1', 'rosa', 1.25)).not.toBe(base)
    expect(spriteKey('garland-md', 'leaf-2', 'rosa', 1.25)).not.toBe(base)
    expect(spriteKey('garland-md', 'leaf-1', 'azul', 1.25)).not.toBe(base)
    expect(spriteKey('garland-md', 'leaf-1', 'rosa', 2)).not.toBe(base)
    expect(spriteKey('garland-md', 'leaf-1', 'rosa', 1.25)).toBe(base)
  })

  it('dirección de datos con el svg codificado', () => {
    expect(svgDataUrl('<svg a="#"/>')).toBe('data:image/svg+xml;charset=utf-8,%3Csvg%20a%3D%22%23%22%2F%3E')
  })
})

describe('SpriteCache', () => {
  it('suelta lo más viejo que nadie usa al pasar del tope y avisa', () => {
    const evict = vi.fn()
    const cache = new SpriteCache<string>(2, evict)
    cache.set('a', '1')
    cache.set('b', '2')
    cache.set('c', '3')
    expect(cache.get('a')).toBeUndefined()
    expect(evict).toHaveBeenCalledWith('a', '1')
    expect(cache.size).toBe(2)
  })

  it('lo que está en uso no se suelta hasta que se libera', () => {
    const evict = vi.fn()
    const cache = new SpriteCache<string>(1, evict)
    cache.set('a', '1')
    cache.acquire('a')
    cache.set('b', '2')
    expect(cache.get('a')).toBe('1')
    expect(cache.size).toBe(2)
    cache.release('a')
    expect(cache.get('a')).toBeUndefined()
    expect(evict).toHaveBeenCalledWith('a', '1')
  })
})
