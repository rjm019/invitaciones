import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  reactive,
  ref,
  type ComputedRef,
  type InjectionKey,
  type Ref,
  watch,
} from 'vue'
import { SpriteCache, pixelsPerUnit, spriteKey, svgDataUrl } from '@/services/artSpriteService'
import { useElementWidth } from '@/composables/useElementWidth'

/** Lo que el baker necesita del navegador (se inyecta, como en useAssetsReady). */
export interface SpriteLoaders {
  /** Pinta el `<svg>` en texto a `width × height` pixeles y devuelve la dirección de la imagen. */
  rasterize: (svg: string, width: number, height: number) => Promise<string>
  /** Libera una imagen que ya nadie usa. */
  revoke: (url: string) => void
  /** Cede el hilo entre pieza y pieza. */
  idle: () => Promise<void>
}

/** Lo que se horneó de una pieza: la pieza se pidió, ya está lista o no se pudo. */
export interface SpriteState {
  status: 'pending' | 'ready' | 'failed'
  url?: string
}

/** Cómo armar la pieza cuando le toca su turno (null si ya no está en pantalla). */
export type SpriteJob = () => { svg: string; width: number; height: number } | null

export interface SpriteBaker {
  /** Estado reactivo de una clave (undefined si nadie la pidió). */
  stateOf: (key: string) => SpriteState | undefined
  /** Pide hornear la clave; true si esta llamada fue la primera (la dueña de la fuente). */
  claim: (key: string, job: SpriteJob) => boolean
  /** Quien muestra la estampa la retiene para que la caché no la suelte; devuelve cómo soltarla. */
  use: (key: string) => () => void
  /** Algo más hace falta antes de dar por terminado (una figura que aún no mide su caja). */
  hold: () => () => void
  /** Se resuelve cuando no queda nada pedido, en turno ni retenido. */
  whenSettled: () => Promise<void>
  stats: () => { baked: number; inline: number; pending: number }
}

const CACHE_MAX = 400

export function createSpriteBaker(loaders: SpriteLoaders): SpriteBaker {
  const states = reactive(new Map<string, SpriteState>())
  const cache = new SpriteCache<string>(CACHE_MAX, (key, url) => {
    loaders.revoke(url)
    states.delete(key)
  })
  const queue: { key: string; job: SpriteJob }[] = []
  let running = false
  let holds = 0
  let waiters: (() => void)[] = []

  const settled = () => holds === 0 && !running && queue.length === 0
  const notify = () => {
    if (!settled()) return
    const list = waiters
    waiters = []
    list.forEach((resolve) => resolve())
  }

  async function pump() {
    if (running) return
    running = true
    while (queue.length) {
      const { key, job } = queue.shift()!
      try {
        await loaders.idle()
        const made = job()
        if (!made) {
          states.delete(key)
          continue
        }
        const url = await loaders.rasterize(made.svg, made.width, made.height)
        cache.set(key, url)
        states.set(key, { status: 'ready', url })
      } catch {
        states.set(key, { status: 'failed' })
      }
    }
    running = false
    notify()
  }

  return {
    stateOf: (key) => states.get(key),
    claim(key, job) {
      if (states.has(key)) return false
      states.set(key, { status: 'pending' })
      queue.push({ key, job })
      void pump()
      return true
    },
    use(key) {
      cache.acquire(key)
      let held = true
      return () => {
        if (!held) return
        held = false
        cache.release(key)
      }
    },
    hold() {
      holds++
      let held = true
      return () => {
        if (!held) return
        held = false
        holds--
        notify()
      }
    },
    whenSettled: () => (settled() ? Promise.resolve() : new Promise((resolve) => waiters.push(resolve))),
    stats() {
      let baked = 0
      let inline = 0
      let pending = 0
      for (const s of states.values()) {
        if (s.status === 'ready') baked++
        else if (s.status === 'failed') inline++
        else pending++
      }
      return { baked, inline, pending }
    },
  }
}

/** Pinta el `<svg>` en un `<canvas>` reutilizado y lo entrega como imagen PNG. Safari no acepta `decode()` con SVG: se espera `load`. */
function browserRasterize(): SpriteLoaders['rasterize'] {
  let canvas: HTMLCanvasElement | null = null
  return async (svg, width, height) => {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('sprite-load'))
      img.src = svgDataUrl(svg)
    })
    canvas ??= document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('sprite-canvas')
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(img, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((resolve) => canvas!.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('sprite-blob')
    return URL.createObjectURL(blob)
  }
}

const browserLoaders: SpriteLoaders = {
  rasterize: browserRasterize(),
  revoke: (url) => URL.revokeObjectURL(url),
  idle: () =>
    new Promise((resolve) => {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(() => resolve(), { timeout: 200 })
      else setTimeout(resolve, 0)
    }),
}

// Un solo baker para toda la página: las 18 guirnaldas se reparten las mismas imágenes.
let shared: SpriteBaker | null = null
export function spriteBaker(): SpriteBaker {
  return (shared ??= createSpriteBaker(browserLoaders))
}

/** Para la pantalla de espera: se resuelve cuando ya no queda nada por hornear. */
export function whenSpritesSettled(): Promise<void> {
  return spriteBaker().whenSettled()
}

/** Para el medidor: estampas horneadas, en línea (fallaron) y pendientes. */
export function spriteStats(): { baked: number; inline: number; pending: number } {
  return spriteBaker().stats()
}

/** Lo que una figura comparte con sus `ArtSprite`. */
export interface ArtSpritesContext {
  baker: SpriteBaker
  /** `inline`: sin estampas (apagadas o sin navegador que mida); `wait`: aún sin medir; `ready`: ya se pueden pedir. */
  mode: ComputedRef<'inline' | 'wait' | 'ready'>
  /** Pixeles por unidad del dibujo, con la densidad de la pantalla. */
  perUnit: ComputedRef<number>
  keyFor: (piece: string) => string
  /** Estilo ya calculado de un trazo. */
  readStyle: (el: Element) => Record<string, string>
  /** Todas esas piezas ya están horneadas (y por tanto la fuente puede dejar de existir). */
  allReady: (pieces: string[]) => boolean
}

const KEY: InjectionKey<ArtSpritesContext> = Symbol('art-sprites')

export function useArtSpritesContext(): ArtSpritesContext | null {
  return inject(KEY, null)
}

/** Propiedades que se leen para la pintura de cada trazo. */
const STYLE_PROPS = [
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-opacity',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'opacity',
] as const

/**
 * Prepara las estampas de una figura (`figure`, p. ej. `garland-md`): mide su caja (`units` es su
 * ancho en unidades del dibujo), lee la firma de la paleta de `variables` (se vuelve a leer si
 * cambia el tema o el evento, como en la vista previa del gestor) y se lo ofrece a sus `ArtSprite`.
 * Con `enabled` en falso, o sin ResizeObserver, todo queda en línea como siempre.
 */
export function provideArtSprites(
  figure: () => string,
  root: Ref<Element | null>,
  units: number,
  variables: readonly string[],
  options: { enabled?: () => boolean; baker?: SpriteBaker; density?: () => number } = {},
): ArtSpritesContext {
  const baker = options.baker ?? spriteBaker()
  const supported = typeof ResizeObserver !== 'undefined'
  const width = useElementWidth(root)
  const palette = ref('')
  const on = () => (options.enabled ? options.enabled() : true)

  const mode = computed<'inline' | 'wait' | 'ready'>(() => {
    if (!supported || !on()) return 'inline'
    return width.value > 0 && palette.value !== '' ? 'ready' : 'wait'
  })
  const perUnit = computed(() =>
    pixelsPerUnit(width.value, units, options.density ? options.density() : (globalThis.devicePixelRatio ?? 1)),
  )

  function readPalette() {
    if (!root.value) return
    const cs = getComputedStyle(root.value)
    palette.value = variables.map((v) => cs.getPropertyValue(v).trim()).join('~') || '-'
  }

  // La figura cuenta como "por terminar" hasta medir su caja y pedir sus piezas.
  let release: (() => void) | null = supported && on() ? baker.hold() : null
  const settle = () => {
    release?.()
    release = null
  }

  let observer: MutationObserver | undefined
  let frame = 0
  onMounted(() => {
    readPalette()
    if (typeof MutationObserver === 'undefined' || !root.value) return
    // El tema o la paleta cambian variables en <html> o en la propia figura (`tone`).
    observer = new MutationObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(readPalette)
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class', 'data-theme'] })
    observer.observe(root.value, { attributes: true, attributeFilter: ['style'] })
  })
  onBeforeUnmount(() => {
    observer?.disconnect()
    cancelAnimationFrame(frame)
    settle()
  })

  // En cuanto hay medida y paleta, sus piezas ya se pidieron en ese mismo cuadro: tras pintarlo, termina la retención.
  watch(mode, (m) => {
    if (m !== 'wait') void nextTick(settle)
  })

  const ctx: ArtSpritesContext = {
    baker,
    mode,
    perUnit,
    keyFor: (piece) => spriteKey(figure(), piece, palette.value, perUnit.value),
    readStyle: (el) => {
      const cs = getComputedStyle(el)
      return Object.fromEntries(STYLE_PROPS.map((p) => [p, cs.getPropertyValue(p)]))
    },
    allReady: (pieces) =>
      mode.value === 'ready' && pieces.every((p) => baker.stateOf(spriteKey(figure(), p, palette.value, perUnit.value))?.status === 'ready'),
  }
  provide(KEY, ctx)
  return ctx
}
