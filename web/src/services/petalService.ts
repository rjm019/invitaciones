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
