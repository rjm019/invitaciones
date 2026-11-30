import { seededRandom } from '@/services/effectsService'

/** Un pétalo que cae: posición, tamaño y ritmo (todo repetible con la misma semilla). */
export interface Petal {
  /** Posición horizontal de salida, en % del ancho. */
  left: number
  /** Lado del pétalo en rem (0.7–1.2). */
  size: number
  /** Segundos que tarda en caer (16–26). */
  duration: number
  /** Retraso negativo en segundos: cada pétalo va en un punto distinto de su caída. */
  delay: number
  /** Vaivén horizontal máximo en px. */
  sway: number
  /** Segundos por vuelta de su giro lento. */
  spin: number
  /** Sentido del giro: 1 o -1. */
  dir: 1 | -1
  /** Inclinación de partida en grados. */
  tilt: number
  /** Opacidad fija del pétalo (0.35–0.65). */
  opacity: number
}

const round = (n: number, digits = 2) => Math.round(n * 10 ** digits) / 10 ** digits

/**
 * Pétalos sutiles para toda la invitación: pocos, chicos, translúcidos y lentos. Con la
 * misma semilla salen siempre los mismos; el retraso los escalona para que no caigan juntos.
 */
export function petalDrift(seed: string, count = 8): Petal[] {
  const rand = seededRandom(`petalos:${seed}`)
  return Array.from({ length: count }, (_, i) => ({
    left: round(((i + rand() * 0.8) / count) * 96 + 2),
    size: round(0.7 + rand() * 0.5),
    duration: round(16 + rand() * 10, 1),
    delay: round(-((i + rand()) / count) * 26, 1),
    sway: Math.round(24 + rand() * 40),
    spin: round(7 + rand() * 6, 1),
    dir: i % 2 === 0 ? 1 : -1,
    tilt: Math.round(rand() * 180),
    opacity: round(0.35 + rand() * 0.3),
  }))
}

/** Una estrellita que cae: como un pétalo, pero más lenta y titilando. */
export interface Star {
  /** Posición horizontal de salida, en % del ancho. */
  left: number
  /** Lado de la estrella en rem (0.55–1). */
  size: number
  /** Segundos que tarda en caer (24–36). */
  duration: number
  /** Retraso negativo en segundos de la caída. */
  delay: number
  /** Vaivén horizontal máximo en px. */
  sway: number
  /** Segundos de cada destello (2.4–4.4). */
  twinkle: number
  /** Retraso negativo en segundos del destello. */
  twinkleDelay: number
  /** Opacidad en su punto más brillante (0.55–0.9). */
  opacity: number
}

/** Estrellitas doradas para toda la invitación; con la misma semilla salen siempre las mismas. */
export function starDrift(seed: string, count = 8): Star[] {
  const rand = seededRandom(`estrellas:${seed}`)
  return Array.from({ length: count }, (_, i) => {
    const twinkle = round(2.4 + rand() * 2, 1)
    return {
      left: round(((i + rand() * 0.8) / count) * 96 + 2),
      size: round(0.55 + rand() * 0.45),
      duration: round(24 + rand() * 12, 1),
      delay: round(-((i + rand()) / count) * 36, 1),
      sway: Math.round(12 + rand() * 24),
      twinkle,
      twinkleDelay: round(-rand() * twinkle, 1),
      opacity: round(0.55 + rand() * 0.35),
    }
  })
}
