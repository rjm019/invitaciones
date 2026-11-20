import { describe, expect, it } from 'vitest'
import { createStallMeter } from '../stallMeterService'

const feed = (times: number[]) => {
  const meter = createStallMeter()
  times.forEach((t) => meter.push(t))
  return meter
}

describe('createStallMeter', () => {
  it('empieza en ceros', () => {
    expect(createStallMeter().stats()).toEqual({ fps: 0, longestStall: 0, stalledTime: 0, frames: 0 })
  })

  it('cuenta cuadros por segundo con cuadros parejos', () => {
    const times = Array.from({ length: 61 }, (_, i) => i * (1000 / 60))
    const stats = feed(times).stats()
    expect(stats.fps).toBeCloseTo(60, 0)
    expect(stats.stalledTime).toBe(0)
  })

  it('no cuenta como atasco un hueco de 50 ms o menos', () => {
    const stats = feed([0, 50, 100]).stats()
    expect(stats.stalledTime).toBe(0)
    expect(stats.longestStall).toBe(50)
  })

  it('suma los huecos de más de 50 ms y guarda el más largo', () => {
    const stats = feed([0, 16, 136, 152, 452, 468]).stats()
    expect(stats.longestStall).toBe(300)
    expect(stats.stalledTime).toBe(420)
    expect(stats.frames).toBe(6)
  })

  it('calcula cuadros por segundo solo con el último segundo', () => {
    const stats = feed([0, 10, 20, 2000, 2100, 2200]).stats()
    expect(stats.fps).toBeCloseTo(10, 5)
  })

  it('reset pone todo en ceros', () => {
    const meter = feed([0, 500, 1000])
    meter.reset()
    expect(meter.stats()).toEqual({ fps: 0, longestStall: 0, stalledTime: 0, frames: 0 })
    meter.push(5000)
    expect(meter.stats().longestStall).toBe(0)
  })
})
