<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import PhotoViewer from '@/components/ui/PhotoViewer.vue'
import { useEvent } from '@/composables/useEvent'
import {
  DECK_VISIBLE,
  deckDragTilt,
  deckKey,
  deckPosition,
  deckRelease,
  deckStep,
  deckTilt,
} from '@/services/deckService'
import { galleryItems } from '@/services/galleryService'
import type { ResolvedSection } from '@/types/event'

/**
 * Galería en mazo ("mazo"): una pila de fotos tipo polaroid con giros leves. Se arrastra la de
 * arriba de lado (pointer events; `touch-action: pan-y` deja el scroll vertical al navegador)
 * y, al soltarla, se va al fondo de la pila; un toque sin arrastrar abre el visor a pantalla
 * completa, las flechas izquierda y derecha cambian de foto y el rótulo de abajo (`subtitulo`:
 * «Desliza para ver más fotos») también es un botón para pasar a la siguiente. Se ven hasta
 * cuatro fotos apiladas; las demás esperan debajo. Solo transform y opacity; con "menos
 * movimiento" las fotos cambian de lugar sin deslizarse. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { resolveAsset } = useEvent()

const photos = computed(() => galleryItems(props.section.photos, resolveAsset.value))
const hint = computed(() => props.section.subtitle ?? 'Desliza para ver más fotos')

const top = ref(0)
const opened = ref<number | null>(null)

// El arrastre de la foto de arriba: lo que lleva movido, escrito en un cuadro de animación.
const drag = ref<{ x: number; tilt: number } | null>(null)
let start: { x: number; y: number; id: number } | null = null
let pending = 0
let frame = 0

function flush() {
  frame = 0
  drag.value = pending === 0 ? null : { x: pending, tilt: deckDragTilt(pending) }
}
function pull(dx: number) {
  pending = dx
  if (!frame) frame = requestAnimationFrame(flush)
}
function settle() {
  cancelAnimationFrame(frame)
  frame = 0
  pending = 0
  drag.value = null
}
onBeforeUnmount(() => cancelAnimationFrame(frame))

function go(step: 1 | -1) {
  if (photos.value.length > 1) top.value = deckStep(top.value, step, photos.value.length)
}

function onDown(e: PointerEvent) {
  if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
  start = { x: e.clientX, y: e.clientY, id: e.pointerId }
  ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
}
function onMove(e: PointerEvent) {
  if (!start || e.pointerId !== start.id) return
  const dx = e.clientX - start.x
  const dy = e.clientY - start.y
  if (Math.abs(dx) > Math.abs(dy)) pull(dx)
}
function onUp(e: PointerEvent) {
  if (!start || e.pointerId !== start.id) return
  const dx = e.clientX - start.x
  const dy = e.clientY - start.y
  start = null
  settle()
  const action = deckRelease(dx, dy)
  if (action === 'next') go(1)
  else if (action === 'tap' && photos.value.length) opened.value = top.value
}
function onCancel() {
  start = null
  settle()
}
function onKey(e: KeyboardEvent) {
  const step = deckKey(e.key)
  if (step === null) return
  e.preventDefault()
  go(step)
}

function cardStyle(i: number) {
  const pos = deckPosition(i, top.value, photos.value.length)
  const moving = pos === 0 ? drag.value : null
  const lift = Math.min(pos, DECK_VISIBLE) * -0.35
  return {
    zIndex: photos.value.length - pos,
    opacity: pos >= DECK_VISIBLE ? 0 : 1,
    transform: moving
      ? `translate3d(${moving.x}px, 0, 0) rotate(calc(${deckTilt(i) + moving.tilt}deg * var(--tilt-scale, 1)))`
      : `translate3d(0, ${lift}rem, 0) rotate(calc(${deckTilt(i)}deg * var(--tilt-scale, 1))) scale(${1 - Math.min(pos, DECK_VISIBLE) * 0.02})`,
    transition: moving ? 'none' : undefined,
  }
}
</script>

<template>
  <div class="gd">
    <h2 v-if="section.title" class="gd__title" data-text="title">{{ section.title }}</h2>

    <div
      v-if="photos.length"
      class="gd__stack"
      tabindex="0"
      role="group"
      aria-roledescription="mazo de fotos"
      :aria-label="`Foto ${top + 1} de ${photos.length}; ${hint}`"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onCancel"
      @keydown="onKey"
    >
      <figure
        v-for="(photo, i) in photos"
        :key="photo.src"
        class="gd__card"
        :style="cardStyle(i)"
        :aria-hidden="deckPosition(i, top, photos.length) !== 0"
      >
        <img
          :src="photo.src"
          :srcset="photo.srcset"
          :sizes="photo.srcset ? '(min-width: 34rem) 20rem, 78vw' : undefined"
          :alt="photo.caption"
          class="gd__img"
          draggable="false"
          loading="lazy"
          decoding="async"
        />
        <figcaption v-if="photo.caption" class="gd__caption" data-text="caption">
          {{ photo.caption }}
        </figcaption>
      </figure>
    </div>

    <button v-if="photos.length > 1" type="button" class="gd__hint" data-text="subtitle" @click="go(1)">
      {{ hint }}
    </button>

    <PhotoViewer v-model:index="opened" :photos="photos" @close="opened = null" />
  </div>
</template>

<style scoped>
.gd {
  container-type: inline-size;
  display: grid;
  justify-items: center;
  gap: 1.4rem;
  max-width: 26rem;
  margin: 0 auto;
  padding-block: var(--space-3);
  text-align: center;
}
.gd__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-display));
  font-weight: 500;
  font-size: calc(1.9rem * var(--t-title-size, 1));
  color: var(--t-title-color, var(--color-oro, var(--color-primary)));
}
.gd__stack {
  position: relative;
  width: min(74cqi, 18rem);
  aspect-ratio: 0.8;
  /* el scroll vertical es del navegador; lo de lado es de la pila */
  touch-action: pan-y;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
}
.gd__stack:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 0.6rem;
}
.gd__card {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  margin: 0;
  padding: 0.65rem 0.65rem 0.4rem;
  background: var(--color-paper, #fff);
  box-shadow:
    0 1px 2px rgb(60 30 40 / 0.2),
    0 10px 18px -8px rgb(60 30 40 / 0.45);
  transition:
    transform calc(0.55s * var(--motion-scale)) cubic-bezier(0.3, 0.7, 0.25, 1),
    opacity calc(0.4s * var(--motion-scale)) ease;
  will-change: transform;
}
.gd__img {
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: cover;
  pointer-events: none;
}
.gd__caption {
  min-height: 1.6rem;
  padding-top: 0.35rem;
  font-family: var(--t-caption-font, var(--font-script));
  font-size: calc(1.15rem * var(--t-caption-size, 1));
  line-height: 1.3;
  color: var(--t-caption-color, var(--color-text));
}
.gd__hint {
  margin: 0;
  padding: 0.3rem 0.6rem;
  border: 0;
  background: transparent;
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-size: calc(0.68rem * var(--t-subtitle-size, 1));
  letter-spacing: 0.26em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--color-text));
  cursor: pointer;
}

@media (prefers-reduced-motion: reduce) {
  .gd__card {
    transition: none;
  }
}
</style>
