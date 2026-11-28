import { describe, expect, it } from 'vitest'
import { noticeDrawings, noticeKey, pendingNotices } from '../noticeService'

describe('noticeService', () => {
  const dress = { kind: 'vestimenta', text: 'All black' }
  const deadline = { kind: 'confirmacion', text: 'Mañana' }

  it('cada plantilla trae su dibujo; la personalizable y las desconocidas, ninguno', () => {
    expect(noticeDrawings('vestimenta')).toHaveLength(2)
    expect(noticeDrawings('ubicacion')).toHaveLength(1)
    expect(noticeDrawings('confirmacion')).toHaveLength(1)
    expect(noticeDrawings('personalizable')).toEqual([])
    expect(noticeDrawings('otro')).toEqual([])
  })

  it('la confirmación se recuerda por día y los demás por su texto', () => {
    expect(noticeKey('t', deadline, 2)).not.toBe(noticeKey('t', deadline, 1))
    expect(noticeKey('t', dress, 2)).toBe(noticeKey('t', dress, 1))
    expect(noticeKey('t', dress)).not.toBe(noticeKey('t', { ...dress, text: 'Blanco' }))
    expect(noticeKey('t', dress)).not.toBe(noticeKey('otro', dress))
  })

  it('deja solo los que faltan por ver', () => {
    const seen = new Set([noticeKey('t', dress)])
    expect(pendingNotices('t', [dress, deadline], 3, (key) => seen.has(key))).toEqual([deadline])
  })
})
