import type { SpritePart } from '@/types/event'

/** Cálculos de los efectos (sin DOM): las secciones solo aplican el resultado con transform/opacity. */

/**
 * Parallax: cuánto mover un elemento según qué tan lejos está su centro del centro de la
 * pantalla. factor 0.06 = se mueve 6 % más lento; nunca más de ±max px.
 */
export function parallaxOffset(
  rect: { top: number; height: number },
  viewportHeight: number,
  factor: number,
  max = 24,
): number {
  const distance = rect.top + rect.height / 2 - viewportHeight / 2
  const offset = -distance * factor
  return Math.max(-max, Math.min(max, Math.round(offset * 10) / 10)) + 0 // + 0: nunca -0
}

export interface Letter {
  char: string
  /** Posición global (para el retraso escalonado). */
  index: number
}

/**
 * Texto → palabras de letras, para el efecto "escribir" letra por letra. Las palabras se
 * mantienen juntas para que el renglón corte entre palabras, no a media palabra.
 */
export function splitLetters(text: string): { words: Letter[][]; count: number } {
  let index = 0
  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => Array.from(word).map((char) => ({ char, index: index++ })))
  return { words, count: index }
}

/**
 * Duración o retraso de un efecto, a la velocidad de la invitación (--motion-scale):
 * motionTime(2.4) → "calc(2.4s * var(--motion-scale))". Para estilos en línea.
 */
export function motionTime(value: number, unit: 's' | 'ms' = 's'): string {
  return `calc(${value}${unit} * var(--motion-scale))`
}

/** Números pseudoaleatorios repetibles a partir de un texto: la misma sección, los mismos destellos. */
export function seededRandom(seed: string): () => number {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    // mulberry32
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const round = (n: number, digits = 2) => Math.round(n * 10 ** digits) / 10 ** digits

export interface Sparkle {
  /** Posición en % de la sección. */
  top: number
  left: number
  /** Tamaño en rem. */
  size: number
  /** Segundos. */
  delay: number
  duration: number
}

/**
 * Destellos dorados que titilan en una sección. Van sobre todo a las orillas (los primeros
 * 15 % y últimos 15 % del ancho) para no quedar encima del texto.
 */
export function sparkles(seed: string, count = 9): Sparkle[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, (_, i) => {
    const edge = i % 3 !== 2 // 2 de cada 3 en las orillas
    const side = rand() < 0.5
    const left = edge ? (side ? 2 + rand() * 13 : 85 + rand() * 13) : 15 + rand() * 70
    return {
      top: round(4 + rand() * 92),
      left: round(left),
      size: round(0.6 + rand() * 0.7),
      delay: round(-rand() * 4),
      duration: round(2.6 + rand() * 2.4),
    }
  })
}

export type ConfettiShape = 'petal' | 'strip' | 'dot' | 'star'

export interface ConfettiPiece {
  /** Punto de salida, en % del ancho de la pantalla. */
  x: number
  /** Desplazamiento final en px. */
  dx: number
  /** Altura del salto (negativo = sube) en px, antes de caer. */
  rise: number
  fall: number
  rotate: number
  delay: number
  duration: number
  size: number
  shape: ConfettiShape
  /** Índice en la lista de colores del tema. */
  color: number
  /** Segundos de cada destello mientras cae (solo las estrellas). */
  twinkle?: number
}

/** Una ráfaga de pétalos y confeti que sale del centro, sube y cae girando. */
export function confetti(seed: string, count = 36, colors = 4): ConfettiPiece[] {
  const rand = seededRandom(seed)
  const shapes: ConfettiShape[] = ['petal', 'strip', 'dot']
  return Array.from({ length: count }, (_, i) => ({
    x: round(42 + rand() * 16),
    dx: Math.round((rand() - 0.5) * 2 * 190),
    rise: -Math.round(120 + rand() * 200),
    fall: Math.round(380 + rand() * 320),
    rotate: Math.round((rand() - 0.5) * 2 * 540),
    delay: round(rand() * 0.25),
    duration: round(2.2 + rand() * 1.4),
    size: round(0.5 + rand() * 0.45),
    shape: shapes[i % shapes.length]!,
    color: i % colors,
  }))
}

/**
 * Una lluvia de estrellitas doradas: salen del centro, se abren más que el confeti, giran
 * poco y caen despacio mientras destellan.
 */
export function starBurst(seed: string, count = 44): ConfettiPiece[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, () => ({
    x: round(38 + rand() * 24),
    dx: Math.round((rand() - 0.5) * 2 * 220),
    rise: -Math.round(140 + rand() * 240),
    fall: Math.round(260 + rand() * 300),
    rotate: Math.round((rand() - 0.5) * 2 * 90),
    delay: round(rand() * 0.3),
    duration: round(2.4 + rand() * 1.1),
    size: round(0.35 + rand() * 0.4),
    shape: 'star' as const,
    color: 0,
    twinkle: round(0.35 + rand() * 0.35),
  }))
}

export interface FlutterPiece {
  /** clip-path que deja ver solo esta figura de la imagen. */
  clip: string
  /** Centro de la figura: alrededor de él aletea y gira. */
  origin: string
  /** Segundos del vaivén y del aleteo, y retraso (negativo: ya va a medio camino). */
  drift: number
  flap: number
  delay: number
}

/** Cada figura de la imagen recortada para moverse sola, con su propio ritmo. */
export function flutterPieces(parts: SpritePart[], seed: string): FlutterPiece[] {
  const rand = seededRandom(seed)
  return parts.map((p) => ({
    clip: `inset(${round(p.y, 1)}% ${round(Math.max(0, 100 - p.x - p.w), 1)}% ${round(Math.max(0, 100 - p.y - p.h), 1)}% ${round(p.x, 1)}%)`,
    origin: `${round(p.x + p.w / 2, 1)}% ${round(p.y + p.h / 2, 1)}%`,
    drift: round(4.5 + rand() * 3),
    flap: round(0.35 + rand() * 0.3),
    delay: round(-rand() * 6),
  }))
}

export interface Glint {
  /** Centro de la figura, en % de la imagen. */
  left: number
  top: number
  /** Tamaño del destello, en % del ancho de la imagen. */
  size: number
  delay: number
  duration: number
}

/** Un destello sobre el centro de cada figura; las grandes, más grandes (hasta un tope). */
export function glints(parts: SpritePart[], seed: string): Glint[] {
  const rand = seededRandom(seed)
  return parts.map((p) => ({
    left: round(p.x + p.w / 2, 1),
    top: round(p.y + p.h / 2, 1),
    size: round(Math.min(18, Math.max(5, Math.min(p.w, p.h) * 0.5)), 1),
    delay: round(-rand() * 3),
    duration: round(1.8 + rand() * 1.8),
  }))
}

export interface CityLight {
  /** Posición en % de la sección. */
  top: number
  left: number
  /** Diámetro en rem. */
  size: number
  /** Cuánto sube y baja, en px. */
  drift: number
  delay: number
  duration: number
}

/**
 * Luces de ciudad: círculos suaves y desenfocados (como las luces de la calle vistas de
 * lejos) que suben, bajan y laten despacio. Más chicas que grandes, y repartidas por toda
 * la sección sin amontonarse: una por franja de alto.
 */
export function cityLights(seed: string, count = 12): CityLight[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, (_, i) => ({
    top: round(((i + rand()) / count) * 92 + 2),
    left: round(3 + rand() * 94),
    size: round(0.7 + rand() ** 2 * 2.8),
    drift: Math.round(10 + rand() * 18),
    delay: round(-rand() * 9),
    duration: round(7 + rand() * 6),
  }))
}

export interface GlitterSpeck {
  /** Punto de salida, en % de la sección. */
  top: number
  left: number
  /** Tamaño en px. */
  size: number
  /** Cuánto cae y cuánto se va de lado, en px. */
  fall: number
  sway: number
  delay: number
  duration: number
  /** Las estrellitas (de 4 puntas) destellan; los puntos solo brillan. */
  star: boolean
}

/**
 * Escarcha: brillitos plateados que caen despacio, se mecen y se apagan. Salen de la mitad
 * de arriba para que se vean caer; uno de cada cuatro es una estrellita de 4 puntas.
 */
export function glitter(seed: string, count = 22): GlitterSpeck[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, (_, i) => ({
    top: round(rand() * 60),
    left: round(2 + rand() * 96),
    size: round(i % 4 === 0 ? 7 + rand() * 5 : 2 + rand() * 2.5, 1),
    fall: Math.round(70 + rand() * 120),
    sway: Math.round((rand() - 0.5) * 2 * 22),
    delay: round(-rand() * 10),
    duration: round(6 + rand() * 6),
    star: i % 4 === 0,
  }))
}

export interface Searchlight {
  /** Base del haz, en % del ancho de la sección. */
  left: number
  /** Ángulos de ida y vuelta, en grados (0 = vertical). */
  from: number
  to: number
  delay: number
  duration: number
}

/**
 * Reflectores: haces de luz que barren el cielo desde abajo, como en un estreno de
 * Broadway. Uno sale de cada lado y se cruzan en el centro; con tres, el del centro va más
 * lento. Cada sección los mueve a su propio ritmo.
 */
export function searchlights(seed: string, count = 2): Searchlight[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, (_, i) => {
    const side = count === 1 ? 0 : (i / (count - 1)) * 2 - 1 // -1 izquierda … 1 derecha
    // El de la izquierda se inclina hacia la derecha y viceversa: se cruzan en el centro.
    const lean = Math.round(-side * (14 + rand() * 6)) + 0
    return {
      left: round(50 + side * (30 + rand() * 6)),
      from: lean - Math.round(16 + rand() * 8),
      to: lean + Math.round(16 + rand() * 8),
      delay: round(-rand() * 8),
      duration: round((side === 0 ? 14 : 9) + rand() * 4),
    }
  })
}

export interface DiscoBall {
  /** Dónde cuelga, en % del ancho de la sección. */
  left: number
  /** Largo de la cadena, en % del alto de la sección. */
  drop: number
  /** Diámetro, en fracción del ancho de la sección (la CSS lo acota en rem). */
  size: number
  /** Segundos por vuelta (cada bola gira a su ritmo; la segunda, al revés). */
  spin: number
  reverse: boolean
  delay: number
}

/**
 * Bolas disco colgadas de arriba: una grande y, con dos, otra más chica y más alta del
 * otro lado. Nunca al centro, donde va el título.
 */
export function discoBalls(seed: string, count = 2): DiscoBall[] {
  const rand = seededRandom(seed)
  const first = rand() < 0.5 ? 'left' : 'right'
  return Array.from({ length: count }, (_, i) => {
    const onLeft = (i % 2 === 0) === (first === 'left')
    return {
      left: round(onLeft ? 13 + rand() * 7 : 80 + rand() * 7),
      drop: round(i === 0 ? 7 + rand() * 6 : 2 + rand() * 4),
      size: round(i === 0 ? 0.2 + rand() * 0.03 : 0.14 + rand() * 0.03),
      spin: round(12 + rand() * 6),
      reverse: i % 2 === 1,
      delay: round(-rand() * 12),
    }
  })
}

export interface DiscoTile {
  /** Centro del espejo en la esfera, en grados. */
  lon: number
  lat: number
  /** Ancho y alto, en fracción del diámetro. */
  w: number
  h: number
  /** Qué tanto refleja (0 = oscuro … 1 = blanco). */
  light: number
}

/**
 * Los espejos de una bola disco: filas de polo a polo, con menos espejos (más angostos)
 * hacia los polos para que todos se vean casi cuadrados. Casi todos grises; los de arriba,
 * que miran a la luz, más claros, y uno de cada ocho encendido.
 */
export function discoTiles(seed: string, rows = 10): DiscoTile[] {
  const rand = seededRandom(seed)
  const step = 180 / rows
  const tiles: DiscoTile[] = []
  for (let r = 0; r < rows; r++) {
    const lat = -90 + step * (r + 0.5)
    const cos = Math.cos((lat * Math.PI) / 180)
    const n = Math.max(3, Math.round(2 * rows * cos))
    for (let c = 0; c < n; c++) {
      const lit = rand() < 0.125
      const base = 0.28 + 0.22 * ((lat + 90) / 180) + rand() * 0.24
      tiles.push({
        lon: round((360 / n) * (c + (r % 2) * 0.5), 1),
        lat: round(lat, 1),
        w: round(((Math.PI * cos) / n) * 0.9, 3),
        h: round((Math.PI / (2 * rows)) * 0.9, 3),
        light: round(lit ? 0.9 + rand() * 0.1 : Math.min(0.85, base)),
      })
    }
  }
  return tiles
}

export interface DiscoRay {
  /** Ángulo, en grados (0 = hacia arriba). */
  angle: number
  /** Largo, en fracción del ancho de la sección. */
  length: number
  delay: number
  duration: number
}

/** Rayos finos que salen de la bola, como la luz que rebota en el humo del salón. */
export function discoRays(seed: string, count = 9): DiscoRay[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, (_, i) => ({
    angle: Math.round((360 / count) * i + rand() * 18),
    length: round(0.35 + rand() * 0.45),
    delay: round(-rand() * 5),
    duration: round(3 + rand() * 3),
  }))
}

export interface DiscoSpot {
  /** Altura, en % de la sección. */
  top: number
  /** Ancho en px (el alto es un poco menor: la luz cae inclinada). */
  size: number
  /** Retraso negativo: dónde va del recorrido al empezar (se reparten a lo ancho). */
  delay: number
  /** Algunos titilan además de recorrer la sección (segundos), y uno de cada cinco es una estrella. */
  twinkle: number | null
  star: boolean
}

/**
 * Reflejos de bola disco: puntos de luz que recorren la sección de lado a lado, todos al
 * mismo ritmo (como los de una bola que gira), repartidos a lo alto y a lo ancho.
 * Recorren `travel` segundos; la sección los mueve con translate (no se pinta de nuevo).
 */
export function discoSpots(seed: string, count = 26, travel = 24): DiscoSpot[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, (_, i) => ({
    top: round(((i + rand()) / count) * 96 + 2),
    size: round(i % 5 === 0 ? 9 + rand() * 6 : 3 + rand() * 4.5, 1),
    delay: round((-((i * 7) % count) / count) * travel - rand() * (travel / count)),
    twinkle: i % 3 === 0 ? round(1.6 + rand() * 2.2) : null,
    star: i % 5 === 0,
  }))
}

export type FoilShape = 'strip' | 'square' | 'disc'

export interface FoilPiece {
  /** Dónde empieza a caer, en % del ancho de la pantalla. */
  left: number
  /** Ancho y alto en rem. */
  width: number
  height: number
  shape: FoilShape
  /** Segundos de cada ciclo (cae el 70 %, el resto espera arriba) y retraso. */
  duration: number
  delay: number
  /** Vaivén de lado mientras cae, en px. */
  sway: number
  /** Segundos de cada vuelta sobre sí mismo (es cuando destella) y su inclinación. */
  flip: number
  tilt: number
  /** Cuál de los tres tonos de plata. */
  shade: number
}

/**
 * Confeti de papel metálico (como las mariposas de NAT, pero lluvia plateada): tiras,
 * cuadritos y lentejuelas que caen girando y destellan al voltearse. Pocos a la vez y a
 * su ritmo: se ve fino, no amontonado.
 */
export function foilConfetti(seed: string, count = 16): FoilPiece[] {
  const rand = seededRandom(seed)
  const shapes: FoilShape[] = ['strip', 'square', 'strip', 'disc']
  return Array.from({ length: count }, (_, i) => {
    const shape = shapes[i % shapes.length]!
    const size = 0.42 + rand() * 0.3
    return {
      left: round(((i + rand()) / count) * 96 + 2),
      width: round(shape === 'strip' ? size * 0.55 : size, 2),
      height: round(shape === 'strip' ? size * 1.5 : size, 2),
      shape,
      duration: round(11 + rand() * 7),
      delay: round(-rand() * 18),
      sway: Math.round((rand() - 0.5) * 2 * 46),
      flip: round(1.1 + rand() * 1.6),
      tilt: Math.round(rand() * 180),
      shade: i % 3,
    }
  })
}

/** Los dibujos de la ciudad (effects/assets/ciudad), en el orden en que se reparten. */
export const CITY_ICONS = [
  'estatua',
  'taxi',
  'empire',
  'pretzel',
  'puente',
  'cafe',
  'manzana',
  'chrysler',
  'hidrante',
  'metro',
  'hotdog',
  'flatiron',
] as const

export interface CityIcon {
  /** Nombre del dibujo (CITY_ICONS). */
  name: (typeof CITY_ICONS)[number]
  top: number
  /** Costado del que asoma. */
  side: 'left' | 'right'
  /** Cuánto se mete en la sección (rem; negativo = parte queda fuera de la orilla). */
  inset: number
  /** Tamaño en rem. */
  size: number
  /** Inclinación en grados. */
  tilt: number
  delay: number
  duration: number
  /** Cuánto sube y baja (px). */
  bob: number
}

/**
 * Íconos de la ciudad: dibujos de línea (la Estatua, un taxi, el Empire State, un pretzel…)
 * que asoman por los costados de la sección, medio fuera de la orilla, y se mecen despacio.
 * Nunca se repite un dibujo en la misma sección ni se meten al centro, donde va el texto.
 */
export function cityIcons(seed: string, count = 6): CityIcon[] {
  const rand = seededRandom(seed)
  const start = Math.floor(rand() * CITY_ICONS.length)
  return Array.from({ length: Math.min(count, CITY_ICONS.length) }, (_, i) => {
    return {
      name: CITY_ICONS[(start + i * 5) % CITY_ICONS.length],
      top: round(((i + 0.5) / count) * 92 + (rand() - 0.5) * 6),
      side: i % 2 === 0 ? 'left' : 'right',
      inset: round(-1.1 + rand() * 0.9, 2),
      size: round(1.8 + rand() * 0.8, 2),
      tilt: Math.round((rand() - 0.5) * 24),
      delay: round(-rand() * 9),
      duration: round(7 + rand() * 6),
      bob: Math.round(5 + rand() * 7),
    }
  })
}

export interface Taxi {
  /** Altura sobre el pie de la sección, en rem. */
  bottom: number
  /** Cruza de derecha a izquierda. */
  reverse: boolean
  delay: number
  /** Segundos que tarda en cruzar toda la sección. */
  duration: number
}

/** Taxis que cruzan la sección por el pie: uno hacia cada lado, a medio camino uno del otro. */
export function taxis(seed: string): Taxi[] {
  const rand = seededRandom(seed)
  return [
    { bottom: 0.2, reverse: false, delay: round(-rand() * 4), duration: 20 },
    { bottom: 0.2, reverse: true, delay: -12, duration: 20 },
  ]
}

/* ------------------------------------------------------------------------------------
 * Efectos de tela y encaje (tema `encaje`, pero globales): FabricAmbience.vue pinta lo que
 * calculan estas funciones. Todo con semilla (misma sección, mismo resultado) y sin DOM.
 * ---------------------------------------------------------------------------------- */

/** Los efectos que pinta FabricAmbience (los demás de encaje son solo CSS sobre la sección). */
export const FABRIC_EFFECTS = [
  'lace-spin',
  'lace-wave',
  'lace-draw',
  'spotlight',
  'spotlight-travel',
  'pearl-glint',
  'satin-sweep',
  'drape-sway',
  'pearl-strands',
  'petals',
  'light-dust',
  'tulle-breathe',
  'papel-picado',
  'marigold',
  'bloom',
  'heartbeat',
  'music-notes',
  'sarape-drift',
  'tile-flip',
  'mariachi-band',
  'balloons',
  'ribbon-curls',
  'bow-tie',
  'clouds',
  'crib-mobile',
  'daisies',
  'bubbles',
  'goose-walk',
  'garland',
  'stork-flight',
  'baby-icons',
  'baby-strip',
  'shooting-stars',
  'rodeo-icons',
  'rodeo-strip',
  'pennants',
  'rocking-horse',
  'palm-trees',
  'pool-strip',
  'water-light',
  'pool-icons',
  'beach-stickers',
  'beach-sun',
  'convertible',
] as const

export interface LaceDoily {
  /** Centro, en % de la sección. */
  top: number
  left: number
  /** Diámetro en cqi (% del ancho de la sección). */
  size: number
  /** Segundos por vuelta (cada uno gira hacia un lado). */
  spin: number
  reverse: boolean
  delay: number
}

/**
 * Carpetas de encaje que giran lento detrás del contenido: una grande y una chica, medio
 * fuera de la sección, en esquinas opuestas (el texto va al centro).
 */
export function laceDoilies(seed: string): LaceDoily[] {
  const rand = seededRandom(seed)
  const flip = rand() < 0.5
  return [
    {
      top: 6,
      left: flip ? 92 : 8,
      size: round(52 + rand() * 10, 1),
      spin: round(110 + rand() * 30, 1),
      reverse: false,
      delay: 0,
    },
    {
      top: 94,
      left: flip ? 6 : 94,
      size: round(34 + rand() * 8, 1),
      spin: round(85 + rand() * 25, 1),
      reverse: true,
      delay: round(-rand() * 30, 1),
    },
  ]
}

/** Un trazo del encaje que se dibuja: un aro, un pétalo (óvalo girado) o una puntada (punto). */
export interface LaceStroke {
  kind: 'ring' | 'petal' | 'dot'
  /** Radio (aro) o distancia al centro (pétalo y puntada), en el lienzo de 200. */
  r: number
  /** Ángulo en grados (pétalo y puntada). */
  angle: number
  /** Segundos de espera antes de aparecer (a velocidad 1). */
  delay: number
}

/**
 * Trazos de un encaje de flor que se "dibuja" de adentro hacia afuera: tres aros, ocho
 * pétalos y dieciséis puntadas de ojal. Cada trazo aparece (opacity + scale) uno tras otro;
 * así el dibujo se arma a trazos sin animar nada más que transform y opacity.
 */
export function laceStrokes(): LaceStroke[] {
  const strokes: LaceStroke[] = []
  let at = 0
  const step = 0.16
  for (const r of [14, 38, 62]) {
    strokes.push({ kind: 'ring', r, angle: 0, delay: round(at) })
    at += step * 2
  }
  for (let i = 0; i < 8; i++) {
    strokes.push({ kind: 'petal', r: 50, angle: i * 45, delay: round(at) })
    at += step
  }
  for (let i = 0; i < 16; i++) {
    strokes.push({ kind: 'dot', r: 86, angle: i * 22.5 + 11.25, delay: round(at) })
    at += step / 2
  }
  strokes.push({ kind: 'ring', r: 94, angle: 0, delay: round(at) })
  return strokes
}

export interface PearlBead {
  /** Posición a lo ancho de la sección, en %. */
  left: number
  /** Retraso del destello (segundos): corre de un extremo al otro, como una luz sobre un collar. */
  delay: number
  /** Cuánto cuelga el collar en ese punto (px): una catenaria suave. */
  sag: number
}

/**
 * Perlas en hilera al borde de arriba: el collar cuelga en arco y un destello las recorre
 * una a una. `count` perlas repartidas parejo; el arco sale de una parábola.
 */
export function pearlBeads(count = 15): PearlBead[] {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1)
    return {
      left: round(3 + t * 94, 1),
      delay: round(t * 3.2),
      sag: Math.round(4 * t * (1 - t) * 22),
    }
  })
}

export interface PearlStrand {
  left: number
  /** Largo del hilo en rem. */
  length: number
  /** Cuánto se mece (grados) y cada cuánto (segundos). */
  swing: number
  duration: number
  /** Retraso de la caída al entrar. */
  drop: number
  delay: number
}

/**
 * Hilos de perlas que cuelgan del borde de arriba: cada uno cae al entrar la sección y
 * luego se balancea. Seis por las orillas (tres a cada lado) y uno corto al centro.
 */
export function pearlStrands(seed: string, count = 7): PearlStrand[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, (_, i) => {
    const side = i % 2 === 0 ? 0 : 1
    const slot = Math.floor(i / 2)
    const left = i === count - 1 ? 50 : side === 0 ? 3 + slot * 3.4 : 97 - slot * 3.4
    return {
      left: round(left + (rand() - 0.5) * 1.2, 1),
      length: round(i === count - 1 ? 2.6 : 3.5 + rand() * 3.5, 1),
      swing: round(1.6 + rand() * 1.6, 1),
      duration: round(4.5 + rand() * 3, 1),
      drop: round(i * 0.12 + rand() * 0.2),
      delay: round(-rand() * 5),
    }
  })
}

export interface Petal {
  left: number
  top: number
  /** Largo del pétalo en px. */
  size: number
  /** Cuánto cae (px), cuánto se va de lado y cuánto da vueltas (grados). */
  fall: number
  sway: number
  turn: number
  delay: number
  duration: number
}

/**
 * Pétalos blancos que caen muy despacio y sobrios: pocos (una docena), grandes y claros,
 * que se mecen y giran suave. Salen de la mitad de arriba para verse caer.
 */
export function petals(seed: string, count = 12): Petal[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, () => ({
    left: round(2 + rand() * 96, 1),
    top: round(-4 + rand() * 50, 1),
    size: round(9 + rand() * 8, 1),
    fall: Math.round(120 + rand() * 150),
    sway: Math.round((rand() - 0.5) * 2 * 36),
    turn: Math.round(60 + rand() * 120) * (rand() < 0.5 ? -1 : 1),
    delay: round(-rand() * 16),
    duration: round(12 + rand() * 8),
  }))
}

export interface LightMote {
  top: number
  left: number
  /** Diámetro en px. */
  size: number
  /** Cuánto sube (px). */
  rise: number
  delay: number
  duration: number
}

/**
 * Polvo de luz: motas pequeñas y nítidas (sin desenfoque, que costaría en el celular) que
 * suben lentísimo y se encienden y apagan. Más numerosas y más chicas que las luces de ciudad.
 */
export function lightDust(seed: string, count = 22): LightMote[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, () => ({
    top: round(20 + rand() * 78, 1),
    left: round(2 + rand() * 96, 1),
    size: round(2 + rand() ** 2 * 5, 1),
    rise: Math.round(28 + rand() * 60),
    delay: round(-rand() * 12),
    duration: round(9 + rand() * 8),
  }))
}

/** Los velos de tul de las orillas: dos de cada lado, de distinto ancho y ritmo. */
export interface TulleVeil {
  side: 'left' | 'right'
  /** Ancho en cqi. */
  width: number
  duration: number
  delay: number
  /** Cuánto se inclina al ondear (grados). */
  skew: number
}

export function tulleVeils(seed: string): TulleVeil[] {
  const rand = seededRandom(seed)
  return (['left', 'right'] as const).flatMap((side) => [
    {
      side,
      width: round(16 + rand() * 4, 1),
      duration: round(8 + rand() * 3, 1),
      delay: round(-rand() * 8, 1),
      skew: round(2.5 + rand(), 1),
    },
    {
      side,
      width: round(9 + rand() * 3, 1),
      duration: round(6 + rand() * 2, 1),
      delay: round(-rand() * 8, 1),
      skew: round(3.5 + rand(), 1),
    },
  ])
}

/* ------------------------------------------------------------------------------------
 * Efectos de fiesta mexicana (globales): papel picado, cempasúchil, flores que brotan,
 * notas musicales y cenefa de azulejos. También con semilla y sin DOM.
 * ---------------------------------------------------------------------------------- */

export interface BuntingFlag {
  /** Hilera (0 = la de arriba) y posición en % del ancho de la sección. */
  row: number
  left: number
  /** Cuál de los 7 colores de la paleta (índice, rota por hilera). */
  color: number
  /** Cuánto se mece (grados), cuánto dura cada vaivén y su retraso (segundos). */
  sway: number
  duration: number
  delay: number
}

/** Dos hileras de banderas (5 a 7 cada una) colgadas de un hilo; cada una se mece a su ritmo. */
export function buntingFlags(seed: string): BuntingFlag[] {
  const rand = seededRandom(seed)
  const flags: BuntingFlag[] = []
  for (let row = 0; row < 2; row++) {
    const count = 5 + Math.floor(rand() * 3)
    for (let i = 0; i < count; i++) {
      flags.push({
        row,
        left: round(((i + 0.5) / count) * 100 + (rand() - 0.5) * 2, 1),
        color: (i + row * 3 + Math.floor(rand() * 2)) % 7,
        sway: round(3 + rand() * 4, 1),
        duration: round(2.6 + rand() * 2.2, 1),
        delay: round(-rand() * 4, 1),
      })
    }
  }
  return flags
}

export interface MarigoldPetal extends Petal {
  /** Tono del pétalo: 0 naranja, 1 rosa, 2 amarillo. */
  tone: number
}

/** Pétalos de cempasúchil: la misma caída que `petals`, en tres tonos. */
export function marigoldPetals(seed: string, count = 14): MarigoldPetal[] {
  const tones = petals(`${seed}:marigold`, count)
  const rand = seededRandom(`${seed}:tone`)
  return tones.map((p) => ({ ...p, tone: Math.floor(rand() * 3) }))
}

export interface BloomFlower {
  /** Esquina: arriba a la izquierda o abajo a la derecha. */
  corner: 'tl' | 'br'
  /** Cuál flor (índice): gerbera rosa, naranja, roja, palo o cempasúchil. */
  kind: number
  /** Posición desde la esquina, en rem, y tamaño en rem. */
  x: number
  y: number
  size: number
  /** Qué tanto se mece (grados), su vaivén y el retraso con que brota (segundos). */
  sway: number
  duration: number
  delay: number
}

/** Tres flores por esquina (dos esquinas opuestas), escalonadas al brotar. */
export function bloomFlowers(seed: string): BloomFlower[] {
  const rand = seededRandom(seed)
  const flowers: BloomFlower[] = []
  let order = 0
  for (const corner of ['tl', 'br'] as const) {
    for (let i = 0; i < 3; i++) {
      flowers.push({
        corner,
        kind: Math.floor(rand() * 5),
        x: round(-0.6 + i * 1.9 + rand() * 0.6, 1),
        y: round(-0.6 + (i % 2) * 2 + rand() * 0.6, 1),
        size: round(3 + rand() * 1.6, 1),
        sway: round(3 + rand() * 4, 1),
        duration: round(4 + rand() * 3, 1),
        delay: round(order * 0.22 + rand() * 0.12, 2),
      })
      order++
    }
  }
  return flowers
}

export interface MusicNote {
  /** Posición horizontal, en % de la sección. */
  left: number
  /** Tamaño en rem y glifo (0 = ♪, 1 = ♫). */
  size: number
  glyph: number
  /** Cuánto sube (px) y cuánto se va de lado (px). */
  rise: number
  drift: number
  delay: number
  duration: number
}

/** Notas (8 a 10) que suben desde el pie con deriva lateral y se desvanecen. */
export function musicNotes(seed: string): MusicNote[] {
  const rand = seededRandom(seed)
  const count = 8 + Math.floor(rand() * 3)
  return Array.from({ length: count }, () => ({
    left: round(4 + rand() * 92, 1),
    size: round(1.1 + rand() * 0.9, 2),
    glyph: rand() < 0.5 ? 0 : 1,
    rise: Math.round(160 + rand() * 140),
    drift: Math.round((rand() - 0.5) * 2 * 40),
    delay: round(-rand() * 10),
    duration: round(7 + rand() * 5),
  }))
}

export interface FlipTile {
  /** Cuál de los 4 azulejos (1 a 4), alternados. */
  tile: number
  /** Retraso con que se voltea (segundos). */
  delay: number
}

/** Cenefa de 7 azulejos que se voltean uno tras otro. */
export function flipTiles(seed: string, count = 7): FlipTile[] {
  const rand = seededRandom(seed)
  return Array.from({ length: count }, (_, i) => ({
    tile: (i % 4) + 1,
    delay: round(i * 0.18 + rand() * 0.08, 2),
  }))
}

/* ------------------------------------------------------------------------------------
 * Efectos de baby shower (globales): globos, listones rizados, nubes, margaritas y burbujas.
 * Con semilla y sin DOM; el moño, el móvil y el gansito son piezas con su propio movimiento.
 * ---------------------------------------------------------------------------------- */

export interface BalloonFlight {
  /** Posición horizontal, en % del ancho: siempre a los costados (el centro queda libre). */
  left: number
  /** Ancho del globo en rem. */
  size: number
  /** Color de la paleta (índice 0 a 4). */
  tone: number
  /** Cuánto se va de lado al subir (px), su retraso y su duración (segundos). */
  drift: number
  delay: number
  duration: number
}

/** Siete globos, repartidos entre los dos costados, que suben a destiempo. */
export function balloonFlights(seed: string): BalloonFlight[] {
  const rand = seededRandom(seed)
  return Array.from({ length: 7 }, (_, i) => {
    const leftSide = i % 2 === 0
    return {
      left: round(leftSide ? 2 + rand() * 13 : 85 + rand() * 11, 1),
      size: round(1.7 + rand() * 0.9, 2),
      tone: (i + Math.floor(rand() * 2)) % 5,
      drift: Math.round((rand() - 0.5) * 2 * 22),
      delay: round(-rand() * 18),
      duration: round(15 + rand() * 9),
    }
  })
}

export interface RibbonCurl {
  /** Esquina de la que cuelga y distancia a ella, en rem. */
  corner: 'l' | 'r'
  x: number
  /** Alto en rem (el ancho sale de él). */
  length: number
  /** Cuánto se mece (grados), su vaivén y su retraso (segundos). */
  sway: number
  duration: number
  delay: number
}

/** Dos rizos por esquina de arriba, de largos distintos, que se mecen cada uno a su ritmo. */
export function ribbonCurls(seed: string): RibbonCurl[] {
  const rand = seededRandom(seed)
  const curls: RibbonCurl[] = []
  for (const corner of ['l', 'r'] as const) {
    for (let i = 0; i < 2; i++) {
      curls.push({
        corner,
        x: round(0.4 + i * 1.9 + rand() * 0.5, 1),
        length: round(i === 0 ? 5.4 + rand() * 1.2 : 3.8 + rand(), 1),
        sway: round(3 + rand() * 3, 1),
        duration: round(2.6 + rand() * 1.8, 1),
        delay: round(-rand() * 3, 1),
      })
    }
  }
  return curls
}

export interface CloudDrift {
  /** Capa: 0 = lejana (chica, lenta y tenue), 1 = cercana. */
  layer: 0 | 1
  /** Altura, en % de la sección, y ancho, en % del ancho de la sección. */
  top: number
  width: number
  /** Segundos que tarda en cruzar y su retraso (negativo: ya va a medio camino). */
  duration: number
  delay: number
}

/** Cinco nubes en dos capas: tres lejanas y lentas, dos cercanas y más rápidas. */
export function cloudDrifts(seed: string): CloudDrift[] {
  const rand = seededRandom(seed)
  return Array.from({ length: 5 }, (_, i) => {
    const layer: 0 | 1 = i < 3 ? 0 : 1
    const duration = layer === 0 ? 90 + rand() * 30 : 55 + rand() * 20
    return {
      layer,
      top: round(layer === 0 ? 6 + rand() * 40 : 30 + rand() * 50, 1),
      width: round(layer === 0 ? 22 + rand() * 10 : 36 + rand() * 12, 1),
      duration: round(duration),
      delay: round(-(i % 3 === 2 ? 0.7 : (i % 3) / 3) * duration - rand() * 6),
    }
  })
}

export interface Daisy {
  /** Posición horizontal del tallo, en % del ancho. */
  left: number
  /** Ancho de la flor en rem. */
  size: number
  /** Cuánto se mece (grados), su vaivén (segundos) y el retraso con que brota. */
  sway: number
  duration: number
  delay: number
}

/** Nueve margaritas al pie que brotan de izquierda a derecha, escalonadas. */
export function daisyRow(seed: string): Daisy[] {
  const rand = seededRandom(seed)
  return Array.from({ length: 9 }, (_, i) => ({
    left: round(((i + 0.5) / 9) * 100 + (rand() - 0.5) * 3, 1),
    size: round(2.3 + rand() * 1.1, 1),
    sway: round(2 + rand() * 2.5, 1),
    duration: round(4 + rand() * 3, 1),
    delay: round(i * 0.18 + rand() * 0.1, 2),
  }))
}

export interface SoapBubble {
  left: number
  /** Diámetro en px. */
  size: number
  /** Cuánto sube (% del alto de la sección, de 40 a 75) y cuánto se va de lado (px). */
  rise: number
  drift: number
  delay: number
  duration: number
}

/** Diez burbujas de jabón que suben con deriva lateral y se desvanecen. */
export function soapBubbles(seed: string): SoapBubble[] {
  const rand = seededRandom(seed)
  return Array.from({ length: 10 }, () => ({
    left: round(3 + rand() * 94, 1),
    size: Math.round(14 + rand() * 24),
    rise: Math.round(40 + rand() * 35),
    drift: Math.round((rand() - 0.5) * 2 * 34),
    delay: round(-rand() * 12),
    duration: round(8 + rand() * 6),
  }))
}

export interface StorkFlight {
  /** Distancia al borde de arriba (rem). */
  top: number
  /** Ancho de la cigüeña (rem). */
  size: number
  /** Cruza de derecha a izquierda (y mira hacia allá). */
  reverse: boolean
  /** Cuánto sube y baja al ondular (px). */
  wave: number
  /** Segundos por ondulación (a velocidad 1). */
  waveTime: number
  /** Segundos del ciclo completo: cruza una vez y la otra cruza en la otra mitad. */
  duration: number
  delay: number
}

/**
 * Dos cigüeñas que cruzan la franja de arriba: una grande hacia la derecha y, más tarde, una
 * más chica y más alta hacia la izquierda (el ciclo es largo y cada sección arranca en otro
 * punto). Cada una ondula suave mientras cruza.
 */
export function storkFlights(seed: string): StorkFlight[] {
  const rand = seededRandom(seed)
  const delay = round(-rand() * 40)
  return [
    {
      top: round(0.5 + rand() * 0.5, 1),
      size: round(6 + rand() * 0.6, 1),
      reverse: false,
      wave: Math.round(7 + rand() * 5),
      waveTime: round(4.6 + rand() * 1.4, 1),
      duration: 90,
      delay,
    },
    {
      top: round(0.9 + rand() * 0.6, 1),
      size: round(4 + rand() * 0.5, 1),
      reverse: true,
      wave: Math.round(5 + rand() * 4),
      waveTime: round(4 + rand() * 1.4, 1),
      duration: 90,
      delay,
    },
  ]
}

/** Dibujos de bebé (`_shared/assets/<nombre>.svg`) que usan `baby-icons` y `baby-strip`. */
export const BABY_ICONS = [
  'osito',
  'biberon',
  'sonaja',
  'patito',
  'zapatitos',
  'chupon',
  'cuna',
  'huellitas',
  'cubo',
  'luna',
] as const

/**
 * Dibujos de rodeo rosa (`_shared/assets/<nombre>.svg`) que usan `rodeo-icons` y
 * `rodeo-strip`: el mismo acomodo que los de bebé, con sombreros, botas, herraduras y moños.
 */
export const RODEO_ICONS = [
  'sombrero-rosa',
  'bota-vaquera',
  'herradura-rosa',
  'lazo-rosa',
  'estrella-sheriff',
  'caballito-mecedor',
] as const

/** Dibujos de alberca (`_shared/assets/<nombre>.svg`) que usa `pool-icons`. */
export const POOL_ICONS = [
  'dona-inflable',
  'lentes-corazon',
  'chancla',
  'pelota-playa',
  'traje-bano',
  'lazo-rosa',
] as const

/** Calcomanías de playa y spa de `beach-stickers`. */
export const BEACH_ICONS = [
  'concha',
  'estrella-mar',
  'coco-bebida',
  'helado',
  'patin',
  'bolsa-playa',
  'tabla-surf',
  'sombrilla',
  'bata-spa',
  'mascarilla-pepino',
  'esmalte',
  'toallas-flor',
  'flor-tropical',
] as const

/**
 * Cuatro calcomanías por sección, dos arriba y dos abajo, pegadas a las orillas; cada sección
 * empieza en otro dibujo para que no se repitan seguidas.
 */
export function beachStickers(seed: string) {
  const start = [...seed].reduce((sum, c) => sum + c.charCodeAt(0), 0)
  return (['tl', 'tr', 'bl', 'br'] as const).map((corner, i) => ({
    corner,
    name: BEACH_ICONS[(start + i * 3) % BEACH_ICONS.length]!,
    delay: -i * 1.1,
  }))
}

/** Los dibujos que dan un saltito en la repisa (los demás se mecen). */
const HOPPERS = new Set(['patito', 'sonaja', 'cubo', 'herradura-rosa', 'estrella-sheriff'])

export interface BabyIcon {
  name: string
  /** Altura en % de la sección y lado en que asoma. */
  top: number
  side: 'left' | 'right'
  /** Distancia a la orilla en rem (negativa: medio fuera, para no pisar el texto). */
  inset: number
  /** Ancho en rem (de 2.2 a 3.4). */
  size: number
  /** Cuánto se mece (grados, ±) y cuánto flota (px). */
  sway: number
  bob: number
  /** Segundos de cada vaivén y retraso con que se empieza a mecer. */
  duration: number
  delay: number
  /** Retraso con que entra (uno tras otro). */
  enter: number
}

/**
 * Cosas de bebé a los costados de la sección (osito, biberón, sonaja, patito…), chicas,
 * a distintas alturas y medio fuera de la orilla, que entran una tras otra y se mecen a
 * destiempo. Nunca se repite un dibujo ni se meten al centro, donde va el texto.
 */
export function babyIcons(
  seed: string,
  count = 6,
  names: readonly string[] = BABY_ICONS,
): BabyIcon[] {
  const rand = seededRandom(seed)
  const start = Math.floor(rand() * names.length)
  // Con pocos dibujos, el paso de 3 repetiría: se recorren de uno en uno.
  const step = names.length % 3 === 0 ? 1 : 3
  return Array.from({ length: Math.min(count, names.length) }, (_, i) => ({
    name: names[(start + i * step) % names.length]!,
    top: round(((i + 0.5) / count) * 90 + (rand() - 0.5) * 6),
    side: i % 2 === 0 ? 'left' : 'right',
    inset: round(-1.2 + rand() * 0.8, 2),
    size: round(2.2 + rand() * 1.2, 2),
    sway: round(3.5 + rand() * 2.5, 1),
    bob: Math.round(3 + rand() * 4),
    duration: round(4 + rand() * 3, 1),
    delay: round(-rand() * 5, 1),
    enter: round(i * 0.3 + rand() * 0.15, 2),
  }))
}

export interface BabyShelfToy {
  name: string
  /** Ancho en rem. */
  size: number
  /** Vaivén (mecerse) o saltito. */
  motion: 'sway' | 'hop'
  /** Cuánto se mece (grados) o salta (px). */
  amount: number
  duration: number
  delay: number
  /** Retraso con que entra. */
  enter: number
}

/**
 * Hilera de juguetes sobre una repisa, al pie: siete dibujos parejos en la base, cada uno
 * con su vaivén (o saltito, los que rebotan) a destiempo. Siempre alterna alto y bajo.
 */
export function babyShelf(seed: string, names: readonly string[] = BABY_ICONS): BabyShelfToy[] {
  const rand = seededRandom(seed)
  const start = Math.floor(rand() * names.length)
  const step = names.length % 3 === 0 ? 1 : 3
  return Array.from({ length: 7 }, (_, i) => {
    const name = names[(start + i * step) % names.length]!
    const hops = HOPPERS.has(name)
    return {
      name,
      size: round((i % 2 === 0 ? 3.2 : 2.7) + rand() * 0.4, 2),
      motion: hops ? 'hop' : 'sway',
      amount: hops ? Math.round(4 + rand() * 3) : round(2.5 + rand() * 2.5, 1),
      duration: round(3.2 + rand() * 2.6, 1),
      delay: round(-rand() * 5, 1),
      enter: round(i * 0.2 + rand() * 0.1, 2),
    }
  })
}

export interface Pennant {
  /** Centro, en % del ancho de la sección. */
  left: number
  /** Dónde cuelga del cordón (rem desde arriba): el cordón se vence al centro. */
  top: number
  /** Cuál de los 5 acabados (rosa, vichy, rosa pálido, cuero, rosa fuerte). */
  color: number
  /** Cuánto se mece (grados), cuánto dura cada vaivén y su retraso (segundos). */
  sway: number
  duration: number
  delay: number
  /** Retraso con que se despliega al llegar (uno tras otro, de izquierda a derecha). */
  enter: number
}

/** Cuánto se vence el cordón de los banderines al centro (rem) y a qué altura se ata. */
export const PENNANT_SAG = 1.1
export const PENNANT_TOP = 0.5

/**
 * Una guirnalda de banderines de feria de lado a lado, arriba de la sección: nueve
 * banderines colgados de un cordón que se vence al centro (la misma curva que dibuja el
 * cordón: y = alto + 4·vencida·x·(1 − x)), alternando cinco acabados. Cada uno se mece
 * desde el cordón a su ritmo.
 */
export function pennantRow(seed: string, count = 9): Pennant[] {
  const rand = seededRandom(`${seed}-banderines`)
  return Array.from({ length: count }, (_, i) => {
    const x = (i + 0.5) / count
    return {
      left: round(x * 100, 1),
      top: round(PENNANT_TOP + 4 * PENNANT_SAG * x * (1 - x), 2),
      color: i % 5,
      sway: round(3 + rand() * 4, 1),
      duration: round(2.4 + rand() * 1.8, 1),
      delay: round(-rand() * 4, 1),
      enter: round(i * 0.08, 2),
    }
  })
}

export interface ShootingStar {
  /** Punto de salida, en % de la sección. */
  top: number
  left: number
  /** Dirección del vuelo en grados (0 = hacia la derecha; siempre bajando). */
  angle: number
  /** Lo que recorre, en cqi (% del ancho de la sección). */
  travel: number
  /** Ancho de la estrella en rem. */
  size: number
  /** Segundos del ciclo completo (vuela solo al principio) y espera de la primera. */
  period: number
  delay: number
}

/**
 * Estrellas fugaces: cada tanto una cruza en diagonal con su estela. Alternan el lado por el
 * que salen y se reparten en alturas distintas; sus ciclos no coinciden.
 */
export function shootingStars(seed: string, count = 2): ShootingStar[] {
  const rand = seededRandom(`${seed}-fugaz`)
  const first = rand() < 0.5
  return Array.from({ length: count }, (_, i) => {
    const toRight = (i % 2 === 0) === first
    const tilt = 18 + rand() * 16
    return {
      top: round(4 + (i * 62) / Math.max(1, count) + rand() * 14, 1),
      left: round(toRight ? -4 + rand() * 24 : 80 + rand() * 24, 1),
      angle: round(toRight ? tilt : 180 - tilt, 1),
      travel: round(62 + rand() * 24, 1),
      size: round(0.8 + rand() * 0.5, 2),
      period: round(7.5 + i * 1.7 + rand() * 2, 1),
      delay: round(0.8 + i * 3.1 + rand() * 1.2, 1),
    }
  })
}

export interface ShowerStar {
  /** Corrimiento del punto de salida, en % del ancho. */
  x: number
  /** A dónde llega, en cqi desde la salida. */
  dx: number
  dy: number
  /** Ancho en rem. */
  size: number
  turn: number
  delay: number
  duration: number
  /** De cinco puntas (si no, de cuatro). */
  five: boolean
}

/**
 * Estallido de estrellas, de un solo disparo: salen juntas de un punto, se abren en abanico
 * (más hacia arriba que hacia abajo), giran y se desvanecen.
 */
export function starShower(seed: string, count = 20): ShowerStar[] {
  const rand = seededRandom(`${seed}-estallido`)
  return Array.from({ length: count }, (_, i) => {
    // Un gajo por estrella, así no se amontonan hacia un lado.
    const angle = ((i + rand() * 0.8) / count) * Math.PI * 2
    const reach = 22 + rand() * 26
    const lift = Math.sin(angle) < 0 ? 1.25 : 0.75
    return {
      x: round(-6 + rand() * 12, 1),
      dx: round(Math.cos(angle) * reach, 1),
      dy: round(Math.sin(angle) * reach * lift, 1),
      size: round(0.9 + rand() * 1.2, 2),
      turn: Math.round((rand() < 0.5 ? -1 : 1) * (90 + rand() * 220)),
      delay: round(rand() * 0.35),
      duration: round(1.9 + rand() * 1.1),
      five: i % 3 === 0,
    }
  })
}
