/**
 * Cola de tareas que se atienden de una en una, cada una en su propio rato libre. Sirve para
 * montar por turnos lo que no hace falta de inmediato (el ambiente de las secciones lejanas) sin
 * que el celular arme todo en un solo cuadro. Pura: el navegador le da `schedule`.
 */

/** Pide un rato libre; devuelve cómo cancelarlo. */
export type IdleSchedule = (run: () => void) => () => void

export interface IdleQueue {
  /** Agrega una tarea y devuelve cómo quitarla si aún no corrió. */
  add: (task: () => void) => () => void
  /** Tareas que faltan por correr. */
  size: () => number
}

export function createIdleQueue(schedule: IdleSchedule): IdleQueue {
  const tasks: (() => void)[] = []
  let cancel: (() => void) | null = null

  function turn() {
    cancel = null
    tasks.shift()?.()
    if (tasks.length) cancel = schedule(turn)
  }

  return {
    add(task) {
      tasks.push(task)
      if (!cancel) cancel = schedule(turn)
      return () => {
        const i = tasks.indexOf(task)
        if (i >= 0) tasks.splice(i, 1)
        if (!tasks.length) {
          cancel?.()
          cancel = null
        }
      }
    },
    size: () => tasks.length,
  }
}
