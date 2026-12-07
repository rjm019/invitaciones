import { describe, expect, it } from 'vitest'
import { parallaxEase, parallaxPoint } from '../parallaxService'

const box = { left: 100, top: 50, width: 200, height: 100 }

describe('parallaxService', () => {
  it('da 0 al centro y ±1 en las orillas', () => {
    expect(parallaxPoint(200, 100, box)).toEqual({ x: 0, y: 0 })
    expect(parallaxPoint(100, 50, box)).toEqual({ x: -1, y: -1 })
    expect(parallaxPoint(300, 150, box)).toEqual({ x: 1, y: 1 })
  })

  it('fuera del recuadro se queda en la orilla y sin tamaño da el centro', () => {
    expect(parallaxPoint(900, -40, box)).toEqual({ x: 1, y: -1 })
    expect(parallaxPoint(10, 10, { ...box, width: 0 })).toEqual({ x: 0, y: 0 })
  })

  it('se acerca de a poco al destino y, cerca, llega', () => {
    const next = parallaxEase({ x: 0, y: 0 }, { x: 1, y: -1 }, 0.5)
    expect(next).toEqual({ x: 0.5, y: -0.5 })
    expect(parallaxEase({ x: 0.999, y: 0 }, { x: 1, y: 0 })).toEqual({ x: 1, y: 0 })
  })
})
