import { describe, expect, it } from 'vitest'
import { buildThreadPath, type ThreadPoint } from '../ribbonPathService'

describe('buildThreadPath', () => {
  it('sin al menos dos puntos no hay camino', () => {
    expect(buildThreadPath([])).toEqual({ back: '', front: [], seals: [], folds: [] })
    expect(buildThreadPath([{ x: 1, y: 1 }]).back).toBe('')
  })

  it('une los puntos en un solo camino continuo con tangente vertical por defecto', () => {
    const { back, front, seals, folds } = buildThreadPath([
      { x: 30, y: 100 },
      { x: 360, y: 500 },
      { x: 30, y: 900 },
    ])
    expect(back.startsWith('M30 100C30 ')).toBe(true)
    expect(back.match(/M/g)).toHaveLength(1)
    expect(back.match(/C/g)).toHaveLength(2)
    expect(back.endsWith('30 900')).toBe(true)
    expect(front).toEqual([])
    expect(seals).toEqual([])
    expect(folds).toEqual([])
  })

  const bridge: ThreadPoint[] = [
    { x: 20, y: 0 },
    { x: 300, y: 380, tout: [-1, 1], fold: true },
    { x: 200, y: 500, front: true, seal: true, fold: true, tin: [-1, 1] },
    { x: 20, y: 700 },
  ]

  it('un punto front hace un puente aparte que empieza y termina donde se le dice', () => {
    const { front, back } = buildThreadPath(bridge)
    expect(front).toHaveLength(1)
    expect(front[0].startsWith('M300 380C')).toBe(true)
    expect(front[0].endsWith('200 500')).toBe(true)
    expect(front[0].match(/M/g)).toHaveLength(1)
    expect(back).toContain('200 500')
  })

  it('pone el lacre en la mitad del puente y un doblez en cada extremo, hacia dentro del puente', () => {
    const { seals, folds } = buildThreadPath(bridge)
    expect(seals).toHaveLength(1)
    expect(seals[0].x).toBeGreaterThan(200)
    expect(seals[0].x).toBeLessThan(300)
    expect(seals[0].y).toBeGreaterThan(380)
    expect(seals[0].y).toBeLessThan(500)
    expect(folds).toHaveLength(2)
    // en el arranque apunta como la salida (abajo-izquierda); en el final, contra la llegada (arriba-derecha)
    expect(folds[0].angle).toBeCloseTo(135, 0)
    expect(folds[1].angle).toBeCloseTo(-45, 0)
  })

  it('puentes seguidos forman un solo trazo y los separados, dos', () => {
    const one = buildThreadPath([{ x: 0, y: 0 }, { x: 10, y: 50, front: true }, { x: 20, y: 100, front: true }, { x: 0, y: 200 }])
    expect(one.front).toHaveLength(1)
    const two = buildThreadPath([{ x: 0, y: 0 }, { x: 10, y: 50, front: true }, { x: 20, y: 100 }, { x: 30, y: 150, front: true }])
    expect(two.front).toHaveLength(2)
  })
})
