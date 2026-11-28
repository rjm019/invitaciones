import { describe, expect, it } from 'vitest'
import { petalDrift } from '../petalService'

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
