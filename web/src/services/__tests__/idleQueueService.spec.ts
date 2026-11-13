import { describe, expect, it } from 'vitest'
import { createIdleQueue } from '../idleQueueService'

function manualSchedule() {
  const pending: (() => void)[] = []
  const schedule = (run: () => void) => {
    pending.push(run)
    return () => {
      const i = pending.indexOf(run)
      if (i >= 0) pending.splice(i, 1)
    }
  }
  return { schedule, pending, flush: () => pending.shift()?.() }
}

describe('idleQueueService', () => {
  it('corre una tarea por rato libre, en orden', () => {
    const { schedule, pending, flush } = manualSchedule()
    const q = createIdleQueue(schedule)
    const ran: number[] = []
    q.add(() => ran.push(1))
    q.add(() => ran.push(2))
    q.add(() => ran.push(3))
    expect(pending).toHaveLength(1)
    flush()
    expect(ran).toEqual([1])
    flush()
    expect(ran).toEqual([1, 2])
    flush()
    expect(ran).toEqual([1, 2, 3])
    expect(pending).toHaveLength(0)
    expect(q.size()).toBe(0)
  })

  it('una tarea quitada no corre y, sin tareas, se cancela el rato libre', () => {
    const { schedule, pending, flush } = manualSchedule()
    const q = createIdleQueue(schedule)
    const ran: string[] = []
    const quitar = q.add(() => ran.push('a'))
    q.add(() => ran.push('b'))
    quitar()
    flush()
    expect(ran).toEqual(['b'])
    const solo = q.add(() => ran.push('c'))
    solo()
    expect(pending).toHaveLength(0)
    expect(q.size()).toBe(0)
  })

  it('una tarea agregada mientras otra corre espera su turno', () => {
    const { schedule, flush } = manualSchedule()
    const q = createIdleQueue(schedule)
    const ran: string[] = []
    q.add(() => {
      ran.push('a')
      q.add(() => ran.push('c'))
    })
    q.add(() => ran.push('b'))
    flush()
    flush()
    flush()
    expect(ran).toEqual(['a', 'b', 'c'])
  })
})
