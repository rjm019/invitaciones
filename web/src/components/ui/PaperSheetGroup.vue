<script setup lang="ts" generic="T extends { id: string }">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useReducedMotion } from '@/composables/useReducedMotion'
import '@/effects/sheets.css'
import '@/effects/frames.css'
import peoniasUrl from '@/themes/_shared/assets/peonias-marco.svg?url'
import type { SheetDef } from '@/types/event'

/**
 * Pliego: una hoja grande de papel con forma y tono que reúne secciones seguidas, separadas por
 * un divisor. El envoltorio lleva la sombra (drop-shadow: la máscara de la hoja no la recorta) y
 * el orden de capas; al llegar a la vista la hoja sube y aparece (solo gira si trae `tilt`) (solo transform y opacity).
 */
const props = defineProps<{
  sheet: SheetDef
  sections: T[]
  /** Posición del pliego en la página: las capas crecen con ella. */
  order?: number
}>()
defineSlots<{ default(props: { section: T }): unknown }>()

const reduced = useReducedMotion()
const root = ref<HTMLElement | null>(null)
const pending = ref(false)
let observer: IntersectionObserver | null = null

const tilt = computed(() => props.sheet.tilt ?? 0)
const wrapStyle = computed(() => ({ zIndex: String(1 + (props.order ?? 0)) }))
const frameUrl = computed(() => {
  const f = props.sheet.frame
  if (!f) return null
  return f === 'peonias' ? peoniasUrl : f
})
const sheetStyle = computed(() => ({
  ...(frameUrl.value ? { '--frame-src': `url("${frameUrl.value}")` } : {}),
  '--sheet-tilt': `${tilt.value}deg`,
  ...(props.sheet.width ? { width: `${props.sheet.width}%` } : {}),
}))

onMounted(() => {
  if (reduced.value || typeof IntersectionObserver === 'undefined' || !root.value) return
  pending.value = true
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      pending.value = false
      observer?.disconnect()
      observer = null
    },
    { threshold: 0.05 },
  )
  observer.observe(root.value)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <div ref="root" class="sheet-wrap" :style="wrapStyle">
    <div
      class="sheet"
      :class="{ 'is-pending': pending }"
      :data-shape="sheet.shape ?? 'straight'"
      :data-tone="sheet.tone ?? 'paper'"
      :data-framed="frameUrl ? '' : undefined"
      :style="sheetStyle"
    >
      <div v-if="frameUrl" class="sheet__frame frame-layer" aria-hidden="true" />
      <template v-for="(section, i) in sections" :key="section.id">
        <div
          v-if="i > 0 && (sheet.divider ?? 'sprig') !== 'none'"
          class="sheet__divider"
          :data-divider="sheet.divider ?? 'sprig'"
          aria-hidden="true"
        />
        <slot :section="section" />
      </template>
    </div>
  </div>
</template>
