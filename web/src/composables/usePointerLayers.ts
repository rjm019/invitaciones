import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { parallaxEase, parallaxPoint, type ParallaxPoint } from '@/services/parallaxService'

/**
 * Capas que siguen al dedo o al cursor: escribe `--px` y `--py` (de -1 a 1) en el elemento,
 * suavizados cuadro a cuadro, y al soltar vuelven al centro. Las capas los usan en `translate`
 * o `rotate` con su profundidad. Con "menos movimiento" no hace nada. Limpia todo al salir.
 */
export function usePointerLayers(target: Ref<HTMLElement | null>) {
  const reduced = useReducedMotion()
  let now: ParallaxPoint = { x: 0, y: 0 }
  let goal: ParallaxPoint = { x: 0, y: 0 }
  let frame = 0

  function paint() {
    frame = 0
    now = parallaxEase(now, goal)
    target.value?.style.setProperty('--px', String(now.x))
    target.value?.style.setProperty('--py', String(now.y))
    if (now.x !== goal.x || now.y !== goal.y) frame = requestAnimationFrame(paint)
  }
  function aim(next: ParallaxPoint) {
    goal = next
    if (!frame) frame = requestAnimationFrame(paint)
  }
  function onMove(e: PointerEvent) {
    const el = target.value
    if (el) aim(parallaxPoint(e.clientX, e.clientY, el.getBoundingClientRect()))
  }
  const onLeave = () => aim({ x: 0, y: 0 })

  onMounted(() => {
    const el = target.value
    if (!el || reduced.value) return
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    el.addEventListener('pointerup', onLeave)
    el.addEventListener('pointercancel', onLeave)
  })
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    const el = target.value
    if (!el) return
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointerleave', onLeave)
    el.removeEventListener('pointerup', onLeave)
    el.removeEventListener('pointercancel', onLeave)
  })
}
