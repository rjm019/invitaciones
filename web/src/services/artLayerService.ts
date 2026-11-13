/**
 * Geometría para partir un dibujo SVG en capas: cada pieza que se mueve vive en su propio `<svg>`
 * chico dentro de un nodo HTML que ocupa toda la caja del dibujo (ancho `width` × alto `height`
 * en unidades del dibujo). Aquí se calcula, en TS puro, dónde va cada pieza (su ventana en
 * coordenadas de la caja) y el origen de giro de cada nodo en porcentaje de la caja.
 *
 * Las transformaciones se escriben como la lista de un atributo `transform` de SVG, de afuera
 * hacia adentro: `[{ translate }, { rotate }, { scale }]` equivale a
 * `translate(…) rotate(…) scale(…)`.
 */

export type Pt = [number, number]

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export type TransformOp =
  | { translate: [number, number] }
  | { rotate: number; around?: Pt }
  | { scale: number | [number, number] }

/** Texto del atributo `transform` de SVG para la lista (el mismo formato que se escribe a mano). */
export function svgTransform(ops: TransformOp[]): string {
  return ops
    .map((op) => {
      if ('translate' in op) return `translate(${op.translate[0]} ${op.translate[1]})`
      if ('rotate' in op) return op.around ? `rotate(${op.rotate} ${op.around[0]} ${op.around[1]})` : `rotate(${op.rotate})`
      return typeof op.scale === 'number' ? `scale(${op.scale})` : `scale(${op.scale[0]} ${op.scale[1]})`
    })
    .join(' ')
}

/** Lleva un punto del espacio local (el más interno) al espacio de afuera. */
export function applyTransform(p: Pt, ops: TransformOp[]): Pt {
  let [x, y] = p
  for (let k = ops.length - 1; k >= 0; k--) {
    const op = ops[k]
    if ('translate' in op) {
      x += op.translate[0]
      y += op.translate[1]
    } else if ('rotate' in op) {
      const [cx, cy] = op.around ?? [0, 0]
      const a = (op.rotate * Math.PI) / 180
      const dx = x - cx
      const dy = y - cy
      x = cx + dx * Math.cos(a) - dy * Math.sin(a)
      y = cy + dx * Math.sin(a) + dy * Math.cos(a)
    } else {
      const [sx, sy] = typeof op.scale === 'number' ? [op.scale, op.scale] : op.scale
      x *= sx
      y *= sy
    }
  }
  return [x, y]
}

/** Caja que contiene los puntos, con `pad` unidades de más por cada lado. */
export function boxOfPoints(points: Pt[], pad = 0): Box {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const x = Math.min(...xs) - pad
  const y = Math.min(...ys) - pad
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y }
}

/** Caja (en el espacio de afuera) de las 4 esquinas transformadas de una caja local. */
export function transformBox(box: Box, ops: TransformOp[]): Box {
  const corners: Pt[] = [
    [box.x, box.y],
    [box.x + box.w, box.y],
    [box.x, box.y + box.h],
    [box.x + box.w, box.y + box.h],
  ]
  return boxOfPoints(corners.map((c) => applyTransform(c, ops)))
}

/** Ventana de una pieza en la caja: su caja local transformada, con `margin` unidades de más. */
export function pieceWindow(localBox: Box, ops: TransformOp[] = [], margin = 2): Box {
  const b = transformBox(localBox, ops)
  return { x: b.x - margin, y: b.y - margin, w: b.w + 2 * margin, h: b.h + 2 * margin }
}

/** `viewBox` y lugar (en % de la caja) del `<svg>` de una pieza; su alto sale del `viewBox`. */
export function piecePlacement(
  win: Box,
  width: number,
  height: number,
): { viewBox: string; style: { left: string; top: string; width: string } } {
  return {
    viewBox: `${win.x} ${win.y} ${win.w} ${win.h}`,
    style: {
      left: `${(win.x / width) * 100}%`,
      top: `${(win.y / height) * 100}%`,
      width: `${(win.w / width) * 100}%`,
    },
  }
}

/** `transform-origin` en % de la caja para un punto del dibujo. */
export function originPercent(p: Pt, width: number, height: number): string {
  return `${(p[0] / width) * 100}% ${(p[1] / height) * 100}%`
}

/** `transform-origin` en % de la ventana de una pieza (la caja de su propio `<img>`) para un punto del dibujo. */
export function originInWindow(p: Pt, win: Box): string {
  return `${((p[0] - win.x) / win.w) * 100}% ${((p[1] - win.y) / win.h) * 100}%`
}
