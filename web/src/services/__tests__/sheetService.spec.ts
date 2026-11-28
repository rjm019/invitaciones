import { describe, expect, it } from 'vitest'
import { groupSheets } from '../sheetService'

const sec = (id: string, sheet_group?: string) => ({ id, sheet_group })

describe('groupSheets', () => {
  it('sin pliegos, cada sección va suelta', () => {
    const runs = groupSheets([sec('a'), sec('b', 'x')], undefined)
    expect(runs).toEqual([
      { sheet: null, sections: [sec('a')] },
      { sheet: null, sections: [sec('b', 'x')] },
    ])
  })

  it('agrupa las seguidas con el mismo pliego', () => {
    const runs = groupSheets([sec('a'), sec('b', 'p'), sec('c', 'p'), sec('d')], [{ id: 'p' }])
    expect(runs.map((r) => [r.sheet?.id ?? null, r.sections.map((s) => s.id)])).toEqual([
      [null, ['a']],
      ['p', ['b', 'c']],
      [null, ['d']],
    ])
  })

  it('el mismo id separado por una suelta son dos tramos', () => {
    const runs = groupSheets([sec('a', 'p'), sec('b'), sec('c', 'p')], [{ id: 'p' }])
    expect(runs.filter((r) => r.sheet)).toHaveLength(2)
  })

  it('un id inexistente se ignora', () => {
    const runs = groupSheets([sec('a', 'nada'), sec('b', 'nada')], [{ id: 'p' }])
    expect(runs.every((r) => r.sheet === null)).toBe(true)
    expect(runs).toHaveLength(2)
  })

  it('alterna el giro si no viene y respeta el que viene', () => {
    const runs = groupSheets(
      [sec('a', 'p'), sec('b', 'q'), sec('c', 'r'), sec('d', 's')],
      [{ id: 'p' }, { id: 'q' }, { id: 'r', tilt: 2 }, { id: 's' }],
    )
    expect(runs.map((r) => r.sheet?.tilt)).toEqual([-0.8, 0.8, 2, 0.8])
  })
})
