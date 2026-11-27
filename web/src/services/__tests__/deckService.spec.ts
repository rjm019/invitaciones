import { describe, expect, it } from 'vitest'
import {
  DECK_SWIPE_MIN,
  DECK_TAP_SLOP,
  deckDragTilt,
  deckKey,
  deckPosition,
  deckRelease,
  deckStep,
  deckTilt,
} from '../deckService'

describe('deckService', () => {
  it('la foto de arriba es la 0 y las demás se cuentan hacia el fondo, dando la vuelta', () => {
    expect([0, 1, 2, 3].map((i) => deckPosition(i, 0, 4))).toEqual([0, 1, 2, 3])
    expect([0, 1, 2, 3].map((i) => deckPosition(i, 2, 4))).toEqual([2, 3, 0, 1])
    expect(deckPosition(0, 0, 0)).toBe(0)
  })

  it('al avanzar, la de arriba va al fondo; al regresar, vuelve la última', () => {
    expect(deckStep(0, 1, 3)).toBe(1)
    expect(deckStep(2, 1, 3)).toBe(0)
    expect(deckStep(0, -1, 3)).toBe(2)
    expect(deckStep(0, 1, 0)).toBe(0)
  })

  it('cada foto gira siempre lo mismo y poco', () => {
    expect(deckTilt(3)).toBe(deckTilt(3))
    for (let i = 0; i < 20; i++) expect(Math.abs(deckTilt(i))).toBeLessThanOrEqual(4.5)
    expect(deckTilt(-1)).toBe(deckTilt(7))
  })

  it('la foto arrastrada gira con el dedo, con tope', () => {
    expect(deckDragTilt(0)).toBe(0)
    expect(deckDragTilt(90)).toBe(5)
    expect(deckDragTilt(-900)).toBe(-14)
  })

  it('soltar: arrastre largo de lado = al fondo; casi quieto = toque; lo demás = regresa', () => {
    expect(deckRelease(-DECK_SWIPE_MIN, 3)).toBe('next')
    expect(deckRelease(DECK_SWIPE_MIN + 20, -10)).toBe('next')
    expect(deckRelease(DECK_TAP_SLOP, -DECK_TAP_SLOP)).toBe('tap')
    expect(deckRelease(0, 0)).toBe('tap')
    expect(deckRelease(DECK_SWIPE_MIN - 1, 0)).toBe('back')
    expect(deckRelease(DECK_SWIPE_MIN + 10, DECK_SWIPE_MIN + 30)).toBe('back')
  })

  it('las flechas de lado cambian de foto; otras teclas no hacen nada', () => {
    expect(deckKey('ArrowRight')).toBe(1)
    expect(deckKey('ArrowLeft')).toBe(-1)
    expect(deckKey('ArrowDown')).toBeNull()
    expect(deckKey('Enter')).toBeNull()
  })
})
