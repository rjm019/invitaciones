/**
 * Capas que siguen al dedo o al cursor: dónde está el puntero dentro de un recuadro, de -1 a 1
 * en cada eje (0 al centro). Cada capa multiplica ese valor por su profundidad en CSS
 * (`translate: calc(var(--px) * 0.6rem) …`), así las de adelante se mueven más.
 */
export interface ParallaxPoint {
  x: number
  y: number
}

export interface ParallaxBox {
  left: number
  top: number
  width: number
  height: number
}

const clamp = (n: number) => Math.max(-1, Math.min(1, n))
const round = (n: number) => Math.round(n * 1000) / 1000

/** Posición del puntero en el recuadro, de -1 a 1; un recuadro sin tamaño da el centro. */
export function parallaxPoint(clientX: number, clientY: number, box: ParallaxBox): ParallaxPoint {
  if (box.width <= 0 || box.height <= 0) return { x: 0, y: 0 }
  return {
    x: round(clamp(((clientX - box.left) / box.width) * 2 - 1)),
    y: round(clamp(((clientY - box.top) / box.height) * 2 - 1)),
  }
}

/** Un paso hacia el destino (suaviza el movimiento entre cuadros); cerca, llega. */
export function parallaxEase(from: ParallaxPoint, to: ParallaxPoint, amount = 0.18): ParallaxPoint {
  const step = (a: number, b: number) => (Math.abs(b - a) < 0.01 ? b : round(a + (b - a) * amount))
  return { x: step(from.x, to.x), y: step(from.y, to.y) }
}
