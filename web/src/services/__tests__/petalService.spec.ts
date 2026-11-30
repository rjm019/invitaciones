import { describe, expect, it } from 'vitest'
import { petalDrift, starDrift } from '../petalService'

describe('petalDrift', () => {
  it('da 8 pétalos por omisión y los mismos con la misma semilla', () => {
    expect(petalDrift('xv')).toHaveLength(8)
    expect(petalDrift('xv')).toEqual(petalDrift('xv'))
    expect(petalDrift('xv')).not.toEqual(petalDrift('otra'))
  })

  it('respeta la cuenta pedida', () => {
    expect(petalDrift('xv', 3)).toHaveLength(3)
    expect(petalDrift('xv', 0)).toEqual([])
  })

  it('mantiene tamaño, duración, opacidad y posición en sus rangos', () => {
    for (const p of petalDrift('rangos', 40)) {
      expect(p.size).toBeGreaterThanOrEqual(0.7)
      expect(p.size).toBeLessThanOrEqual(1.2)
      expect(p.duration).toBeGreaterThanOrEqual(16)
      expect(p.duration).toBeLessThanOrEqual(26)
      expect(p.opacity).toBeGreaterThanOrEqual(0.35)
      expect(p.opacity).toBeLessThanOrEqual(0.65)
      expect(p.left).toBeGreaterThanOrEqual(0)
      expect(p.left).toBeLessThanOrEqual(100)
      expect(p.delay).toBeLessThanOrEqual(0)
    }
  })

  it('escalona los retrasos y alterna el sentido del giro', () => {
    const petals = petalDrift('xv')
    expect(new Set(petals.map((p) => p.delay)).size).toBe(8)
    expect(petals.map((p) => p.dir)).toEqual([1, -1, 1, -1, 1, -1, 1, -1])
  })
})

describe('starDrift', () => {
  it('da 8 estrellitas repetibles con la misma semilla', () => {
    expect(starDrift('xv')).toHaveLength(8)
    expect(starDrift('xv')).toEqual(starDrift('xv'))
    expect(starDrift('xv')).not.toEqual(starDrift('otra'))
    expect(starDrift('xv', 0)).toEqual([])
  })

  it('son chicas, caen más lento que los pétalos y titilan', () => {
    for (const s of starDrift('rangos', 40)) {
      expect(s.size).toBeGreaterThanOrEqual(0.55)
      expect(s.size).toBeLessThanOrEqual(1)
      expect(s.duration).toBeGreaterThanOrEqual(24)
      expect(s.duration).toBeLessThanOrEqual(36)
      expect(s.twinkle).toBeGreaterThanOrEqual(2.4)
      expect(s.twinkle).toBeLessThanOrEqual(4.4)
      expect(s.opacity).toBeGreaterThanOrEqual(0.55)
      expect(s.opacity).toBeLessThanOrEqual(0.9)
      expect(s.delay).toBeLessThanOrEqual(0)
      expect(s.twinkleDelay).toBeLessThanOrEqual(0)
    }
  })
})
