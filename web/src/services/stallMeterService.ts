/**
 * Medidor de atascos: con la hora de cada cuadro calcula cuadros por segundo, el atasco más
 * largo y el tiempo atascado (la suma de los huecos de más de 50 ms entre cuadros).
 * Lógica pura: no toca el DOM ni el reloj; quien lo usa pasa la hora de cada cuadro.
 */

/** Un hueco mayor a esto entre dos cuadros cuenta como atasco (ms). */
export const STALL_THRESHOLD_MS = 50

/** Ventana de la que sale el valor de cuadros por segundo (ms). */
const FPS_WINDOW_MS = 1000

export interface StallStats {
  /** Cuadros por segundo en el último segundo. */
  fps: number
  /** Hueco más largo entre dos cuadros desde el último reinicio (ms). */
  longestStall: number
  /** Suma de los huecos de más de 50 ms desde el último reinicio (ms). */
  stalledTime: number
  /** Cuadros contados desde el último reinicio. */
  frames: number
}

export interface StallMeter {
  /** Registra un cuadro con su hora (ms, como `requestAnimationFrame`). */
  push(time: number): void
  /** Pone todo en ceros. */
  reset(): void
  stats(): StallStats
}

export function createStallMeter(): StallMeter {
  let last: number | null = null
  let longest = 0
  let stalled = 0
  let frames = 0
  let recent: number[] = []

  return {
    push(time) {
      if (last !== null) {
        const gap = time - last
        if (gap > longest) longest = gap
        if (gap > STALL_THRESHOLD_MS) stalled += gap
      }
      last = time
      frames++
      recent.push(time)
      const from = time - FPS_WINDOW_MS
      let drop = 0
      while (drop < recent.length - 1 && recent[drop] < from) drop++
      if (drop > 0) recent = recent.slice(drop)
    },
    reset() {
      last = null
      longest = 0
      stalled = 0
      frames = 0
      recent = []
    },
    stats() {
      const span = recent.length > 1 ? recent[recent.length - 1] - recent[0] : 0
      return {
        fps: span > 0 ? ((recent.length - 1) * 1000) / span : 0,
        longestStall: longest,
        stalledTime: stalled,
        frames,
      }
    },
  }
}
