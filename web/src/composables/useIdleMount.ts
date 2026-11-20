import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { createIdleQueue, type IdleSchedule } from '@/services/idleQueueService'

/** Un rato libre del navegador (con tope de espera) o, donde no exista, un temporizador corto. */
const browserSchedule: IdleSchedule = (run) => {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(run, { timeout: 1500 })
    return () => cancelIdleCallback(id)
  }
  const id = setTimeout(run, 60)
  return () => clearTimeout(id)
}

// Una sola cola para toda la página: cada sección monta lo suyo en su turno.
const queue = createIdleQueue(browserSchedule)

/**
 * `true` cuando le toca su turno de montar algo que no urge. Mientras `wanted()` sea falso no
 * se pone en la cola; una vez en `true`, se queda. Si la sección se desmonta antes, sale de la cola.
 */
export function useIdleMount(wanted: () => boolean): Ref<boolean> {
  const turn = ref(false)
  let leave: (() => void) | null = null
  const stop = watch(
    wanted,
    (want) => {
      if (!want || turn.value || leave) return
      leave = queue.add(() => {
        leave = null
        turn.value = true
      })
    },
    { immediate: true },
  )
  onBeforeUnmount(() => {
    stop()
    leave?.()
  })
  return turn
}
