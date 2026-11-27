/**
 * Mazo de fotos (galería `mazo`): una pila de polaroids donde la de arriba se manda al fondo.
 * Aquí solo está la lógica pura (qué foto va en qué lugar de la pila, cuánto se gira cada
 * una, qué hace un gesto y qué tecla avanza); el componente pinta y mueve.
 */

/** Lo que tiene que arrastrarse una foto de lado para mandarla al fondo (px). */
export const DECK_SWIPE_MIN = 48
/** Hasta aquí un movimiento del dedo sigue siendo un toque (px). */
export const DECK_TAP_SLOP = 8
/** Fotos que se alcanzan a ver apiladas (las demás esperan debajo, sin pintarse). */
export const DECK_VISIBLE = 4

export type DeckRelease = 'next' | 'tap' | 'back'

/** Lugar de la foto `index` en la pila: 0 es la de arriba. */
export function deckPosition(index: number, top: number, count: number): number {
  if (count <= 0) return 0
  return (((index - top) % count) + count) % count
}

/** La foto de arriba que sigue (o la anterior), dando la vuelta en los extremos. */
export function deckStep(top: number, step: 1 | -1, count: number): number {
  if (count <= 0) return 0
  return (((top + step) % count) + count) % count
}

/** Giro leve de cada foto, en grados: siempre el mismo para la misma foto (de -4,5° a 4,5°). */
export function deckTilt(index: number): number {
  const steps = [-3, 2, -1.5, 4, -4.5, 1, 3.5, -2]
  return steps[((index % steps.length) + steps.length) % steps.length]
}

/** Giro de la foto que se arrastra, según lo que lleva movido de lado (máximo 14°). */
export function deckDragTilt(dx: number): number {
  return Math.max(-14, Math.min(14, dx / 18))
}

/**
 * Qué hace un gesto al soltar: arrastrar de lado lo suficiente manda la foto al fondo; casi
 * no moverse es un toque (abre el visor); lo demás (poco, o más de alto que de ancho) la
 * regresa a su lugar.
 */
export function deckRelease(dx: number, dy: number): DeckRelease {
  const ax = Math.abs(dx)
  const ay = Math.abs(dy)
  if (Math.max(ax, ay) <= DECK_TAP_SLOP) return 'tap'
  if (ax >= DECK_SWIPE_MIN && ax > ay) return 'next'
  return 'back'
}

/** Tecla que cambia de foto: flecha derecha avanza e izquierda regresa (arriba y abajo siguen siendo el scroll). */
export function deckKey(key: string): 1 | -1 | null {
  if (key === 'ArrowRight') return 1
  if (key === 'ArrowLeft') return -1
  return null
}
