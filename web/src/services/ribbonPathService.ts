/** Hilo conductor: camino del listón a partir de puntos medidos en la página (todo en px, puro). */

type Vec = [number, number]

export interface ThreadPoint {
  x: number
  y: number
  /** Tangente de llegada y de salida (por defecto, hacia abajo). `t` fija las dos. */
  t?: Vec
  tin?: Vec
  tout?: Vec
  /** El tramo que llega a este punto va POR DELANTE de la pieza (un puente). */
  front?: boolean
  /** Lacre en la mitad del puente que llega a este punto. */
  seal?: boolean
  /** El listón se dobla aquí por el borde de la hoja (arranque o final de un puente). */
  fold?: boolean
}

export interface ThreadFold {
  x: number
  y: number
  /** Grados: hacia dónde apunta el doblez (hacia dentro del puente). */
  angle: number
}

export interface ThreadPath {
  /** Camino completo y continuo (va detrás de los pliegos). */
  back: string
  /** Un trazo por cada puente (o varios seguidos) que cruza por delante. */
  front: string[]
  seals: { x: number; y: number }[]
  folds: ThreadFold[]
}

const TENSION = 0.4
const DOWN: Vec = [0, 1]

const n = (v: number) => String(Math.round(v * 10) / 10)
const unit = ([x, y]: Vec): Vec => {
  const l = Math.hypot(x, y) || 1
  return [x / l, y / l]
}

interface Cubic {
  p0: Vec
  c1: Vec
  c2: Vec
  p1: Vec
}

function cubic(a: ThreadPoint, b: ThreadPoint): Cubic {
  const k = Math.hypot(b.x - a.x, b.y - a.y) * TENSION
  const [ox, oy] = unit(a.tout ?? a.t ?? DOWN)
  const [ix, iy] = unit(b.tin ?? b.t ?? DOWN)
  return {
    p0: [a.x, a.y],
    c1: [a.x + ox * k, a.y + oy * k],
    c2: [b.x - ix * k, b.y - iy * k],
    p1: [b.x, b.y],
  }
}

const seg = (c: Cubic) => `C${n(c.c1[0])} ${n(c.c1[1])} ${n(c.c2[0])} ${n(c.c2[1])} ${n(c.p1[0])} ${n(c.p1[1])}`
const mid = (c: Cubic) => ({
  x: (c.p0[0] + 3 * c.c1[0] + 3 * c.c2[0] + c.p1[0]) / 8,
  y: (c.p0[1] + 3 * c.c1[1] + 3 * c.c2[1] + c.p1[1]) / 8,
})

/**
 * Une los puntos (de arriba abajo) en UN solo camino continuo de curvas Bézier. Los tramos que
 * llegan a un punto `front` se devuelven también aparte: son puentes por delante de la hoja. Cada
 * punto `fold` da la posición y el ángulo de un doblez (la cinta se dobla por el borde).
 */
export function buildThreadPath(points: ThreadPoint[]): ThreadPath {
  const out: ThreadPath = { back: '', front: [], seals: [], folds: [] }
  if (points.length < 2) return out
  out.back = `M${n(points[0].x)} ${n(points[0].y)}`
  let open = ''
  for (let i = 1; i < points.length; i++) {
    const c = cubic(points[i - 1], points[i])
    out.back += seg(c)
    if (points[i].front) {
      open = open || `M${n(c.p0[0])} ${n(c.p0[1])}`
      open += seg(c)
      if (points[i].seal) out.seals.push(mid(c))
      if (!points[i + 1]?.front) {
        out.front.push(open)
        open = ''
      }
    }
  }
  points.forEach((p, i) => {
    if (!p.fold) return
    let v: Vec | null = null
    if (p.front) v = unit([-(p.tin ?? p.t ?? DOWN)[0], -(p.tin ?? p.t ?? DOWN)[1]])
    else if (points[i + 1]?.front) v = unit(p.tout ?? p.t ?? DOWN)
    if (v) out.folds.push({ x: p.x, y: p.y, angle: (Math.atan2(v[1], v[0]) * 180) / Math.PI })
  })
  return out
}
