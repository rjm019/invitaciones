<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { pixelSize, serializeSprite, viewBoxSize } from '@/services/artSpriteService'
import { useArtSpritesContext, type SpriteJob } from '@/composables/useArtSprites'

/**
 * Una pieza de acuarela como estampa: el dibujo (con su filtro de grano) se pinta una vez y todas
 * las figuras iguales muestran la misma imagen. Va dentro de una figura que llamó a
 * `provideArtSprites`; el dibujo va en el slot, en las unidades de `viewBox`. La primera
 * instancia de una clave pinta su fuente oculta, la serializa y la hornea; las demás esperan y
 * muestran el mismo `<img>`. Si hornear falla (o no hay figura, o la figura las apagó), pinta el
 * `<svg>` en línea dentro de un `<span>`: lo de siempre. La raíz recibe la clase y el estilo de
 * quien la usa (lugar, origen de giro y animación).
 */
const props = defineProps<{ name: string; viewBox: string }>()

const ctx = useArtSpritesContext()
const svgEl = ref<SVGSVGElement | null>(null)
const owner = ref(false)
const lastUrl = ref('')

// Sin figura, o sin estampas para esta figura: todo en línea.
const key = computed(() => (ctx && ctx.mode.value === 'ready' ? ctx.keyFor(props.name) : ''))
const state = computed(() => (key.value ? ctx!.baker.stateOf(key.value) : undefined))
const inline = computed(() => !ctx || ctx.mode.value === 'inline' || state.value?.status === 'failed')

const make: SpriteJob = () => {
  const el = svgEl.value
  if (!el || !ctx) return null
  const { w, h } = viewBoxSize(props.viewBox)
  const size = pixelSize(w, h, ctx.perUnit.value)
  const svg = serializeSprite(
    el,
    size,
    ctx.readStyle,
    (id) => (el.querySelector(`[id="${id}"]`) ?? document.getElementById(id))?.outerHTML ?? null,
  )
  return { svg, width: size.width, height: size.height }
}

// La primera instancia de una clave la pide (en setup, para que las demás ya la vean pedida); si la
// clave cambia (otra paleta) o la estampa se pierde, se vuelve a pedir.
watch(
  [key, state],
  () => {
    if (key.value && !state.value) owner.value = ctx!.baker.claim(key.value, make)
  },
  { immediate: true },
)
watch(
  state,
  (s) => {
    if (s?.status === 'ready' && s.url) lastUrl.value = s.url
  },
  { immediate: true },
)
// Mientras se muestra, la caché no la suelta.
watch(
  key,
  (k, _old, onCleanup) => {
    if (k) onCleanup(ctx!.baker.use(k))
  },
  { immediate: true },
)

const shownUrl = computed(() => {
  if (inline.value) return ''
  const s = state.value
  if (s?.status === 'ready') return s.url ?? ''
  return owner.value ? '' : lastUrl.value
})
const showSource = computed(() => inline.value || (owner.value && state.value?.status === 'pending'))
</script>

<template>
  <img v-if="shownUrl" :src="shownUrl" alt="" draggable="false" class="art-sprite" />
  <span v-else-if="showSource" class="art-sprite" :class="{ 'art-sprite--source': !inline && !lastUrl }">
    <svg ref="svgEl" :viewBox="viewBox" focusable="false"><slot /></svg>
  </span>
  <span v-else class="art-sprite" />
</template>

<style scoped>
.art-sprite {
  display: block;
}
.art-sprite > svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}
/* La fuente de una estampa que aún se hornea: se calcula, no se pinta. */
.art-sprite--source {
  visibility: hidden;
  pointer-events: none;
}
</style>
