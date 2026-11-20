/**
 * Estampas: una pieza de acuarela (con su filtro de grano) se pinta una vez, se vuelve imagen y
 * se reparte a todas las figuras iguales. Aquí va la parte pura: armar el `<svg>` independiente de
 * una pieza (con la pintura ya calculada en línea), la clave, el tamaño en pixeles, la dirección
 * de datos y la caché con tope. Nada toca el DOM global: quien llama pasa los lectores.
 */

/** Propiedades de pintura que se calculan y se escriben en cada trazo. */
export const PAINT_PROPS = [
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-opacity',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'opacity',
] as const

/** Valores de fábrica de SVG: no hace falta escribirlos. */
const DEFAULTS: Record<string, string> = {
  fill: 'rgb(0, 0, 0)',
  'fill-opacity': '1',
  'fill-rule': 'nonzero',
  stroke: 'none',
  'stroke-opacity': '1',
  'stroke-width': '1px',
  'stroke-linecap': 'butt',
  'stroke-linejoin': 'miter',
  'stroke-dasharray': 'none',
  opacity: '1',
}

/** Estilo ya calculado de un elemento (por ejemplo `getComputedStyle`). */
export type StyleReader = (el: Element) => Record<string, string>
/** Texto de la definición (`<filter>`, degradado) con ese id, o null si no existe. */
export type DefFinder = (id: string) => string | null

const SKIP_ATTRS = new Set(['class', 'style', 'id'])
const URL_ID = /url\(\s*["']?#([^"')\s]+)/g

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

/**
 * El `<svg>` de una pieza como texto independiente: su `viewBox`, los trazos con la pintura en
 * línea (`fill`, `stroke`, opacidades, grosor y remates) y, en `<defs>`, lo que cite con `url(#id)`.
 */
export function serializeSprite(
  svg: Element,
  size: { width: number; height: number },
  readStyle: StyleReader,
  findDef: DefFinder,
): string {
  const ids = new Set<string>()

  const walk = (el: Element): string => {
    const tag = el.tagName
    if (tag === 'defs' || tag === 'style' || tag === 'filter') return ''
    let attrs = ''
    for (const a of Array.from(el.attributes)) {
      if (SKIP_ATTRS.has(a.name) || a.name.startsWith('data-') || a.name.startsWith('aria-')) continue
      for (const m of a.value.matchAll(URL_ID)) ids.add(m[1])
      attrs += ` ${a.name}="${escapeAttr(a.value)}"`
    }
    if (tag !== 'g') {
      const style = readStyle(el)
      for (const prop of PAINT_PROPS) {
        const v = style[prop]
        if (v && v !== DEFAULTS[prop]) attrs += ` ${prop}="${escapeAttr(v)}"`
      }
    }
    const inner = Array.from(el.children).map(walk).join('')
    return `<${tag}${attrs}>${inner}</${tag}>`
  }

  const body = Array.from(svg.children).map(walk).join('')
  const defs = [...ids].map((id) => findDef(id) ?? '').join('')
  const viewBox = escapeAttr(svg.getAttribute('viewBox') ?? '')
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="${viewBox}">` +
    (defs ? `<defs>${defs}</defs>` : '') +
    body +
    '</svg>'
  )
}

/** Pixeles por unidad del dibujo: el ancho de la caja × la densidad (tope 3), en pasos de 1/8 para compartir. */
export function pixelsPerUnit(boxWidthPx: number, units: number, density: number): number {
  if (!(boxWidthPx > 0) || !(units > 0)) return 0
  return Math.ceil(((boxWidthPx * Math.min(Math.max(density, 1), 3)) / units) * 8) / 8
}

/** Tamaño en pixeles de la imagen de una pieza cuyo `viewBox` mide `w` × `h` unidades. */
export function pixelSize(w: number, h: number, perUnit: number): { width: number; height: number } {
  return { width: Math.max(1, Math.ceil(w * perUnit)), height: Math.max(1, Math.ceil(h * perUnit)) }
}

/** Medidas (ancho y alto) de un atributo `viewBox`. */
export function viewBoxSize(viewBox: string): { w: number; h: number } {
  const n = viewBox.trim().split(/[\s,]+/).map(Number)
  return { w: n[2] || 0, h: n[3] || 0 }
}

/** Clave de una estampa: figura + pieza + firma de la paleta + pixeles por unidad. */
export function spriteKey(figure: string, piece: string, palette: string, perUnit: number): string {
  return `${figure}|${piece}|${palette}|${perUnit}`
}

/** Dirección de datos de un SVG en texto, para cargarlo en una `Image`. */
export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/**
 * Caché con tope: guarda un valor por clave y cuenta quién lo usa. Al pasar del tope se sueltan
 * las entradas más viejas que nadie usa (`onEvict` libera su recurso).
 */
export class SpriteCache<T> {
  private values = new Map<string, T>()
  private refs = new Map<string, number>()

  constructor(
    private readonly max: number,
    private readonly onEvict: (key: string, value: T) => void,
  ) {}

  get size(): number {
    return this.values.size
  }

  get(key: string): T | undefined {
    return this.values.get(key)
  }

  set(key: string, value: T): void {
    this.values.delete(key)
    this.values.set(key, value)
    this.trim(key)
  }

  acquire(key: string): void {
    this.refs.set(key, (this.refs.get(key) ?? 0) + 1)
  }

  release(key: string): void {
    const n = (this.refs.get(key) ?? 0) - 1
    if (n > 0) this.refs.set(key, n)
    else this.refs.delete(key)
    this.trim()
  }

  /** Suelta lo más viejo que nadie usa (menos `keep`, la que acaba de entrar). */
  private trim(keep?: string): void {
    for (const [key, value] of this.values) {
      if (this.values.size <= this.max) return
      if (key === keep || this.refs.has(key)) continue
      this.values.delete(key)
      this.onEvict(key, value)
    }
  }
}
