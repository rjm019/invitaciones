import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { timeLeft, type TimeLeft } from '@/services/countdownService'
import { useSectionState } from '@/composables/useSectionState'

/**
 * Cuenta regresiva que se actualiza cada segundo y limpia su intervalo al desmontar. Dentro de
 * una sección, solo avanza cuando la sección está cerca de la pantalla; al volver se pone al día.
 */
export function useCountdown(startsAt: () => string | null): Ref<TimeLeft> {
  const left = ref<TimeLeft>(timeLeft(startsAt()))
  const section = useSectionState()
  let timer: ReturnType<typeof setInterval> | undefined

  const stop = () => {
    clearInterval(timer)
    timer = undefined
  }
  const start = () => {
    stop()
    left.value = timeLeft(startsAt())
    if (left.value.isOver) return
    timer = setInterval(() => {
      left.value = timeLeft(startsAt())
      if (left.value.isOver) stop()
    }, 1000)
  }

  onMounted(() => {
    // Sin sección, o con la sección cerca, corre; lejos no hay intervalo.
    if (!section || section.near.value) start()
    else stop()
  })
  if (section) {
    watch(section.near, (near) => (near ? start() : stop()))
  }
  onBeforeUnmount(stop)

  return left
}
