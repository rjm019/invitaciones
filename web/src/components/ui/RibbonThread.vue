<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import { useMonogram } from '@/composables/useMonogram'
import '@/effects/thread.css'
import { buildThreadPath, type ThreadPath, type ThreadPoint } from '@/services/ribbonPathService'

/**
 * Hilo conductor: un listón de satén que nace en `[data-thread-start]`, baja alternando orillas por
 * los huecos entre tramos (detrás de los pliegos), cruza por delante de las secciones con
 * `data-thread-pin` (con lacre) o `data-thread-front` (sin él) y termina en `[data-thread-end]`.
 * Vive dentro de la rejilla (su padre). Se mide al cambiar tamaño o contenido y al cargar fuentes e
 * imágenes; nunca con el scroll. Todo el dibujo es estático.
 */
const props = defineProps<{ initials?: string }>()

const START_REACH = 70
const EDGE_GAP = 4 // el centro del listón nunca a menos de (ancho/2 + 4px) de la orilla de la pantalla
const EYELET_MAX = 48 // un marcador más angosto que esto es un ojal: el listón pasa justo por él
const EYELET_REACH = 46 // si el ojal no dice de qué pieza cuelga
const FALLBACK_MARGIN = 0.05
const TIE = { across: 0.25, down: 0.18, cap: 0.3 }
const PIN = { across: 0.35, down: 0.18, cap: 0.3, inset: 0.08 }

const root = ref<HTMLElement | null>(null)
const paths = ref<ThreadPath>({ back: '', front: [], seals: [], folds: [] })
const foldHalf = ref(13) // media anchura del listón (1.6rem)
const on = ref(false)
const sealTone = ref<'gold' | 'burgundy'>('burgundy')
const sealPlain = ref(false)
const themeInitials = ref('')
const monogram = useMonogram(() => props.initials)
const sealInitials = computed(() => {
  const own = (props.initials ?? '').trim() !== ''
  if (!own && themeInitials.value) return themeInitials.value
  return monogram.value.join('') || 'XV'
})

let grid: HTMLElement | null = null
let resize: ResizeObserver | null = null
let mutation: MutationObserver | null = null
let frame = 0
let signature = ''
const timers: ReturnType<typeof setTimeout>[] = []

interface Rect {
  left: number
  right: number
  top: number
  width: number
  height: number
}
interface Item {
  kind: 'sheet' | 'pin' | 'front' | 'eyelet'
  rect: Rect
  /** Ojal: media anchura de la pieza que cuelga, hasta donde llega el tramo delantero. */
  reach?: number
}

/**
 * Un solo camino: baja por el margen de un lado, pasa por debajo de la hoja al otro y, en la
 * esquina de arriba, sale por delante (puente entre el borde de arriba y el lateral, con doblez en
 * cada extremo) para seguir por el margen de ese lado. Cada pliego y cada pieza anclada es un puente.
 */
function collect(g: HTMLElement): ThreadPoint[] {
  const box = g.getBoundingClientRect()
  const width = box.width
  const rel = (el: Element): Rect => {
    const r = el.getBoundingClientRect()
    return { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, width: r.width, height: r.height }
  }
  const start = g.querySelector('[data-thread-start]')
  if (!start) return []
  const s = rel(start)
  const marked = '[data-thread-pin], [data-thread-front]'
  const items: Item[] = []
  const sheets: Rect[] = []
  for (const el of Array.from(g.children).filter((c) => c !== root.value)) {
    const self = el.matches(marked)
    if (el.classList.contains('sheet-wrap')) {
      const sheet = rel(el.querySelector('.sheet') ?? el)
      sheets.push(sheet)
      items.push({ kind: 'sheet', rect: sheet })
    }
    // Si la sección trae un punto propio (un ojal), el listón pasa por él y no por toda la sección.
    const inner = Array.from(el.querySelectorAll(marked))
    for (const m of self && !inner.length ? [el] : inner) {
      const r = rel(m)
      if (r.width <= EYELET_MAX) {
        const hang = m.parentElement ? m.parentElement.getBoundingClientRect().width / 2 : 0
        items.push({ kind: 'eyelet', rect: r, reach: hang > r.width ? hang : EYELET_REACH })
        continue
      }
      const inset = r.width * PIN.inset
      items.push({
        kind: m.hasAttribute('data-thread-pin') ? 'pin' : 'front',
        rect: { ...r, left: r.left + inset, right: r.right - inset, width: r.width - 2 * inset },
      })
    }
  }
  const end = g.querySelector('[data-thread-end]')
  const e = end ? rel(end) : null

  const edgeL = sheets.length ? Math.min(...sheets.map((r) => r.left)) : width * FALLBACK_MARGIN * 2
  const edgeR = sheets.length ? Math.max(...sheets.map((r) => r.right)) : width * (1 - FALLBACK_MARGIN * 2)
  // Nunca más cerca de la orilla de la pantalla (ni de la rejilla) que media anchura del listón + 4px.
  const keep = foldHalf.value + EDGE_GAP
  const minX = Math.max(keep, keep - box.left)
  const maxX = Math.min(width, window.innerWidth - box.left) - keep
  const clampX = (x: number) => Math.min(Math.max(x, minX), maxX)
  const margin = { left: clampX(edgeL / 2), right: clampX(width - (width - edgeR) / 2) }

  const pts: ThreadPoint[] = [
    { x: s.left, y: s.top, t: [0.45, 0.9] },
    { x: s.left + START_REACH * 0.3, y: s.top + START_REACH, front: true },
  ]
  let cur: 'left' | 'right' = s.left < width / 2 ? 'left' : 'right'
  let curY = s.top + START_REACH
  const sorted = items.filter((it) => it.rect.top > curY).sort((a, b) => a.rect.top - b.rect.top)
  for (const it of sorted) {
    if (e && it.rect.top > e.top - 200) break
    if (it.rect.top < curY + 40) continue
    const r = it.rect
    if (it.kind === 'eyelet') {
      // Baja por el margen, entra al ojal desde un lado y sale por el otro (tramo delantero).
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      const dir = cur === 'left' ? 1 : -1
      const reach = it.reach ?? EYELET_REACH
      const tie: 'left' | 'right' = cur === 'left' ? 'right' : 'left'
      pts.push({ x: margin[cur], y: Math.max(curY + 8, cy - reach), tout: [dir * 0.5, 0.85] })
      pts.push({ x: cx - dir * reach, y: cy - 10, tin: [dir * 0.8, 0.5], tout: [dir, 0.25], fold: true })
      pts.push({ x: cx, y: cy, t: [dir, 0.2], front: true })
      pts.push({ x: cx + dir * reach, y: cy + 10, t: [dir, 0.25], front: true, fold: true })
      curY = cy + 40
      pts.push({ x: margin[tie], y: curY, tin: [dir * 0.5, 0.85] })
      cur = tie
      continue
    }
    const conf = it.kind === 'sheet' ? TIE : PIN
    const tie: 'left' | 'right' = cur === 'left' ? 'right' : 'left'
    const toward = tie === 'left' ? -1 : 1
    const across = r.width * conf.across
    const down = Math.min(r.height * conf.down, r.width * conf.cap)
    const top = { x: tie === 'left' ? r.left + across : r.right - across, y: r.top }
    const side = { x: tie === 'left' ? r.left : r.right, y: r.top + down }
    const bridge: [number, number] = [side.x - top.x, side.y - top.y]
    pts.push({ x: margin[cur], y: Math.max(curY + 8, r.top + r.width * 0.1), tout: [toward * 0.5, 0.85] })
    pts.push({ x: top.x, y: top.y, tin: [toward * 0.6, -0.8], tout: bridge, fold: true })
    pts.push({
      x: side.x,
      y: side.y,
      tin: bridge,
      tout: [toward * 0.3, 0.95],
      front: true,
      fold: true,
      seal: it.kind === 'pin',
    })
    curY = side.y + 30
    pts.push({ x: margin[tie], y: curY })
    cur = tie
  }
  if (e) {
    pts.push({ x: margin[cur], y: Math.max(curY + 8, e.top - 160) })
    pts.push({ x: e.left, y: e.top })
  }
  return pts.length > 2 ? pts : []
}

function measure() {
  frame = 0
  if (!grid) return
  const points = collect(grid)
  const key = JSON.stringify(points.map((p) => [Math.round(p.x), Math.round(p.y), p.front ? 1 : 0])) + grid.clientWidth
  if (key === signature) return
  signature = key
  paths.value = buildThreadPath(points)
  if (paths.value.back && !on.value) requestAnimationFrame(() => (on.value = true))
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(measure)
}

onMounted(async () => {
  grid = root.value?.parentElement ?? null
  if (!grid) return
  const css = getComputedStyle(document.documentElement)
  foldHalf.value = (parseFloat(css.fontSize) || 16) * 0.8 // media anchura del listón (1.6rem)
  themeInitials.value = css.getPropertyValue('--seal-initials').replace(/["'\s]/g, '')
  sealTone.value = css.getPropertyValue('--seal-tone').trim() === 'gold' ? 'gold' : 'burgundy'
  sealPlain.value = css.getPropertyValue('--seal-serif').trim() !== ''

  if (typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(schedule)
    resize.observe(grid)
    for (const el of Array.from(grid.children)) if (el !== root.value) resize.observe(el)
    grid.querySelectorAll('[data-thread-start], [data-thread-pin], [data-thread-front], [data-thread-end]').forEach((el) => resize?.observe(el))
  }
  if (typeof MutationObserver !== 'undefined') {
    mutation = new MutationObserver((records) => {
      // Lo que cambia dentro del propio hilo no cuenta.
      if (records.every((r) => root.value?.contains(r.target))) return
      resize?.disconnect()
      if (grid) {
        resize?.observe(grid)
        for (const el of Array.from(grid.children)) if (el !== root.value) resize?.observe(el)
        grid.querySelectorAll('[data-thread-start], [data-thread-pin], [data-thread-front], [data-thread-end]').forEach((el) => resize?.observe(el))
      }
      schedule()
    })
    mutation.observe(grid, { childList: true, subtree: true })
  }
  grid.addEventListener('load', schedule, true)
  void document.fonts?.ready?.then(schedule)
  await nextTick()
  schedule()
  // Imágenes y fuentes que llegan tarde mueven los tramos: un par de medidas más.
  for (const ms of [600, 1800]) timers.push(setTimeout(schedule, ms))
})

onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame)
  resize?.disconnect()
  mutation?.disconnect()
  grid?.removeEventListener('load', schedule, true)
  timers.forEach(clearTimeout)
  resize = mutation = null
  grid = null
})
</script>

<template>
  <div ref="root" class="ribbon-thread" :class="{ 'is-on': on }" aria-hidden="true" data-ribbon-thread>
    <div class="ribbon-thread__layer ribbon-thread__layer--back">
      <svg v-if="paths.back" class="ribbon-thread__svg">
        <path class="ribbon-thread__shadow" :d="paths.back" />
        <path class="ribbon-thread__edge" :d="paths.back" />
        <path class="ribbon-thread__body" :d="paths.back" />
        <path class="ribbon-thread__sheen" :d="paths.back" />
      </svg>
    </div>
    <div class="ribbon-thread__layer ribbon-thread__layer--front">
      <svg v-if="paths.front.length" class="ribbon-thread__svg">
        <template v-for="(d, i) in paths.front" :key="i">
          <path class="ribbon-thread__shadow" :d="d" />
          <path class="ribbon-thread__edge" :d="d" />
          <path class="ribbon-thread__body" :d="d" />
          <path class="ribbon-thread__sheen" :d="d" />
        </template>
        <path
          v-for="(f, i) in paths.folds"
          :key="`f${i}`"
          class="ribbon-thread__fold"
          :d="`M${-foldHalf} 0L${foldHalf} 0L0 ${foldHalf * 1.15}Z`"
          :transform="`translate(${f.x} ${f.y}) rotate(${f.angle - 90})`"
        />
      </svg>
      <span
        v-for="(seal, i) in paths.seals"
        :key="i"
        class="ribbon-thread__seal"
        :style="{ left: `${seal.x}px`, top: `${seal.y}px` }"
      >
        <WaxSeal :tone="sealTone" :plain="sealPlain" size="100%" :initials="sealInitials" :seed="`hilo-${i}`" />
      </span>
    </div>
  </div>
</template>
