import { describe, expect, it } from 'vitest'
import {
  applyTransform,
  boxOfPoints,
  originInWindow,
  originPercent,
  piecePlacement,
  pieceWindow,
  svgTransform,
  transformBox,
  type TransformOp,
} from '../artLayerService'

const close = (a: number[], b: number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 6))

describe('artLayerService', () => {
  it('escribe el transform de SVG igual que a mano', () => {
    expect(svgTransform([{ translate: [1000, 0] }, { scale: [-1, 1] }, { rotate: 3, around: [500, 150] }])).toBe(
      'translate(1000 0) scale(-1 1) rotate(3 500 150)',
    )
    expect(svgTransform([{ translate: [944, 124] }, { scale: 1.08 }])).toBe('translate(944 124) scale(1.08)')
    expect(svgTransform([])).toBe('')
  })

  it('aplica la lista de adentro hacia afuera, como SVG', () => {
    const ops: TransformOp[] = [{ translate: [10, 20] }, { rotate: 90 }, { scale: 2 }]
    close(applyTransform([1, 0], ops), [10, 22])
    close(applyTransform([5, 5], [{ translate: [1000, 0] }, { scale: [-1, 1] }]), [995, 5])
    close(applyTransform([600, 150], [{ rotate: 180, around: [500, 150] }]), [400, 150])
  })

  it('caja de puntos con margen y caja de 4 esquinas transformadas', () => {
    expect(boxOfPoints([[0, 0], [10, -4]], 1)).toEqual({ x: -1, y: -5, w: 12, h: 6 })
    const b = transformBox({ x: 0, y: 0, w: 10, h: 4 }, [{ rotate: 90 }])
    close([b.x, b.y, b.w, b.h], [-4, 0, 4, 10])
  })

  it('ventana con 2 unidades de margen y su lugar en % de la caja', () => {
    const win = pieceWindow({ x: 0, y: 0, w: 10, h: 10 }, [{ translate: [100, 35] }])
    expect(win).toEqual({ x: 98, y: 33, w: 14, h: 14 })
    expect(piecePlacement(win, 1000, 350)).toEqual({
      viewBox: '98 33 14 14',
      style: { left: `${(98 / 1000) * 100}%`, top: `${(33 / 350) * 100}%`, width: `${(14 / 1000) * 100}%` },
    })
  })

  it('origen en % de la caja: nudo y borde izquierdo a media altura de una hoja', () => {
    expect(originPercent([500, 175], 1000, 350)).toBe('50% 50%')
    // hoja: caja de relleno local x 0..37, y −11..12.4 → origen local (0, 0.7)
    const ops: TransformOp[] = [{ translate: [300, 200] }, { rotate: 90 }, { scale: 2 }]
    close(applyTransform([0, -11 + 23.4 / 2], ops), [298.6, 200])
  })

  it('origen en % de la ventana de la pieza (su propio img)', () => {
    const win = { x: 98, y: 33, w: 14, h: 14 }
    expect(originInWindow([105, 40], win)).toBe('50% 50%')
    expect(originInWindow([98, 33], win)).toBe('0% 0%')
    expect(originInWindow([112, 47], win)).toBe('100% 100%')
  })
})
