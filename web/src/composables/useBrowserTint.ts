import { onBeforeUnmount, watch, type Ref } from 'vue'
import { tintBrowser } from '@/services/browserTintService'

/**
 * Pinta las barras del navegador del color del elemento mientras exista (una portada a pantalla
 * completa) y devuelve lo que había al quitarse o al salir.
 */
export function useBrowserTint(element: Ref<HTMLElement | null>) {
  let restore: (() => void) | null = null
  const clear = () => {
    restore?.()
    restore = null
  }
  watch(
    element,
    (el) => {
      clear()
      if (el) restore = tintBrowser(el.ownerDocument, getComputedStyle(el).backgroundColor)
    },
    { flush: 'post' },
  )
  onBeforeUnmount(clear)
}
