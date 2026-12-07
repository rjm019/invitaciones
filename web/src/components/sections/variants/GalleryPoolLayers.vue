<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import PhotoViewer from '@/components/ui/PhotoViewer.vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { usePointerLayers } from '@/composables/usePointerLayers'
import {
  DECK_VISIBLE,
  deckDragTilt,
  deckKey,
  deckPosition,
  deckRelease,
  deckStep,
} from '@/services/deckService'
import { galleryItems } from '@/services/galleryService'
import type { ResolvedSection } from '@/types/event'

/**
 * Galería en capas con arco de globos (`capas-globos`): arriba el arco de globos en rosas y
 * blanco; debajo, las fotos en arcos de marco blanco apiladas en capas, abiertas en abanico (la
 * de arriba derecha, las de atrás giradas a un lado y al otro). La de arriba se arrastra de
 * lado y se va al fondo; un toque sin arrastrar abre el visor; los puntos de abajo llevan a
 * cada foto y las flechas del teclado también cambian. La pila sigue al dedo o al cursor
 * (`usePointerLayers`): cada capa a distinta profundidad. La foto de arriba lleva su racimito
 * de globos. Solo transform y opacity; con "menos movimiento" cambian sin deslizarse. Sirve en
 * cualquier tema (reusa la lógica de `deckService`).
 */
const props = defineProps<{ section: ResolvedSection }>()
const { resolveAsset } = useEvent()

const photos = computed(() => galleryItems(props.section.photos, resolveAsset.value))
const hint = 'Desliza o toca los puntos'
const top = ref(0)
const opened = ref<number | null>(null)
const root = ref<HTMLElement | null>(null)
const inView = useInView(root, { threshold: 0.1 })
usePointerLayers(root)

// Globos del arco: posición (% del ancho, rem de alto), diámetro (rem) y tono.
const ARCH = [
  [2, 3.4, 2.6, 0], [9, 1.9, 3.2, 1], [18, 1.2, 2.4, 2], [26, 0.2, 3.4, 0], [37, 0.5, 2.5, 1],
  [46, 0, 3.1, 2], [56, 0.4, 2.6, 0], [64, 0.1, 3.4, 1], [75, 1.1, 2.5, 2], [83, 1.7, 3.3, 0],
  [92, 3.3, 2.6, 1],
] as const
// El abanico de las capas de atrás: giro (°) y corrimiento (% del ancho) por lugar en la pila.
const FAN = [
  [0, 0],
  [-11, -26],
  [10, 26],
  [-4, -10],
] as const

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
  if (Math.abs(dx) > Math.abs(e.clientY - start.y)) pull(dx)
}
function onUp(e: PointerEvent) {
  if (!start || e.pointerId !== start.id) return
  const action = deckRelease(e.clientX - start.x, e.clientY - start.y)
  start = null
  settle()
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
  const [turn, shift] = FAN[Math.min(pos, FAN.length - 1)]!
  const moving = pos === 0 ? drag.value : null
  const depth = Math.min(pos, DECK_VISIBLE)
  return {
    zIndex: photos.value.length - pos,
    opacity: pos >= DECK_VISIBLE ? 0 : 1,
    '--d': String(1 - depth * 0.3),
    transform: moving
      ? `translate3d(${moving.x}px, 0, 0) rotate(${moving.tilt}deg)`
      : `translate3d(${shift}%, ${depth * -0.5}rem, 0) rotate(${turn}deg) scale(${1 - depth * 0.1})`,
    transition: moving ? 'none' : undefined,
  }
}
</script>

<template>
  <div ref="root" class="gl" :class="{ 'is-in': inView }">
    <div class="gl__arch" aria-hidden="true">
      <span
        v-for="([x, y, d, t], i) in ARCH"
        :key="i"
        class="gl__balloon"
        :class="`gl__balloon--${t}`"
        :style="{ left: `${x}%`, top: `${y}rem`, width: `${d}rem` }"
      />
    </div>
    <h2 v-if="section.title" class="gl__title" data-text="title">{{ section.title }}</h2>
    <p v-if="section.subtitle" class="gl__subtitle" data-text="subtitle">{{ section.subtitle }}</p>

    <div
      v-if="photos.length"
      class="gl__stack"
      tabindex="0"
      role="group"
      aria-roledescription="fotos en capas"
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
        class="gl__card"
        :class="{ 'is-top': i === top }"
        :style="cardStyle(i)"
        :aria-hidden="i !== top"
      >
        <span class="gl__frame">
          <img
            :src="photo.src"
            :srcset="photo.srcset"
            :sizes="photo.srcset ? '(min-width: 34rem) 18rem, 70vw' : undefined"
            :alt="photo.caption"
            class="gl__img fx-photo"
            draggable="false"
            loading="lazy"
            decoding="async"
          />
        </span>
        <span class="gl__bunch" aria-hidden="true"><i /><i /><i /></span>
        <figcaption v-if="photo.caption" class="gl__caption" data-text="caption">{{ photo.caption }}</figcaption>
      </figure>
    </div>

    <div v-if="photos.length > 1" class="gl__dots">
      <button
        v-for="(photo, i) in photos"
        :key="photo.src"
        type="button"
        class="gl__dot"
        :class="{ 'is-on': i === top }"
        :aria-label="`Ver foto ${i + 1}`"
        :aria-current="i === top"
        @click="top = i"
      />
    </div>
    <p v-if="photos.length > 1" class="gl__hint">{{ hint }}</p>

    <PhotoViewer v-model:index="opened" :photos="photos" @close="opened = null" />
  </div>
</template>

<style scoped>
.gl {
  container-type: inline-size;
  display: grid;
  justify-items: center;
  text-align: center;
}
.gl__arch {
  position: relative;
  justify-self: stretch;
  height: 6rem;
}
.gl__balloon,
.gl__bunch i {
  position: absolute;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(
    circle at 34% 30%,
    rgb(255 255 255 / 0.9) 0 7%,
    var(--gl-tone) 32%,
    color-mix(in srgb, var(--gl-tone) 82%, #7a0045)
  );
  --gl-tone: var(--color-primary);
}
.gl__balloon {
  translate: calc(var(--px, 0) * -0.4rem) 0;
}
.gl__balloon--1 {
  --gl-tone: var(--color-primary-soft);
}
.gl__balloon--2 {
  --gl-tone: #fff4f9;
}
.gl__title,
.gl__subtitle {
  margin: 0;
}
.gl__subtitle {
  margin-top: 0.2rem;
}
.gl__stack {
  position: relative;
  width: min(60cqi, 16rem);
  aspect-ratio: 3 / 4.1;
  margin-top: 2.4rem;
  touch-action: pan-y;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  translate: calc(var(--px, 0) * 0.5rem) calc(var(--py, 0) * 0.3rem);
}
.gl__stack:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 0.8rem;
}
.gl__card {
  position: absolute;
  inset: 0;
  margin: 0;
  transition:
    transform calc(0.55s * var(--motion-scale)) cubic-bezier(0.3, 1.15, 0.4, 1),
    opacity calc(0.4s * var(--motion-scale)) ease;
  will-change: transform;
}
.gl__stack {
  opacity: 0;
}
.gl.is-in .gl__stack {
  animation: gl-in calc(0.8s * var(--motion-scale)) cubic-bezier(0.3, 1.3, 0.5, 1) both;
}
.gl__frame {
  display: block;
  height: 100%;
  padding: 0.4rem;
  border-radius: 999px 999px 1rem 1rem;
  background: #fff;
  box-shadow:
    0 0 0 0.18rem var(--color-primary-soft),
    var(--shadow-card);
  translate: calc(var(--px, 0) * var(--d) * 0.6rem) calc(var(--py, 0) * var(--d) * 0.4rem);
}
.gl__img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 30%;
  border-radius: 999px 999px 0.75rem 0.75rem;
  pointer-events: none;
}
.gl__bunch {
  position: absolute;
  right: -0.6rem;
  bottom: -0.9rem;
  width: 3.4rem;
  height: 3.2rem;
  opacity: 0;
  transition: opacity calc(0.3s * var(--motion-scale)) ease;
  pointer-events: none;
}
.gl__card.is-top .gl__bunch {
  opacity: 1;
}
.gl__bunch i {
  width: 1.8rem;
  right: 0;
  bottom: 1rem;
}
.gl__bunch i:nth-child(2) {
  --gl-tone: var(--color-primary-soft);
  width: 1.4rem;
  right: 1.4rem;
  bottom: 0.4rem;
}
.gl__bunch i:nth-child(3) {
  --gl-tone: #fff4f9;
  width: 1.2rem;
  right: 0.4rem;
  bottom: 0;
}
.gl__caption {
  margin-top: 0.6rem;
  font-size: calc(0.85rem * var(--t-caption-size, 1));
}
.gl__dots {
  display: flex;
  gap: 0.55rem;
  margin-top: 2.6rem;
}
.gl__dot {
  width: 0.7rem;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--color-primary-soft);
  cursor: pointer;
  transition: transform calc(0.3s * var(--motion-scale)) ease;
}
.gl__dot.is-on {
  background: var(--color-primary);
  transform: scale(1.35);
}
.gl__hint {
  margin: 0.8rem 0 0;
  font-family: var(--font-caps);
  font-weight: 700;
  font-size: 0.68rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--color-accent-strong);
}
@keyframes gl-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .gl__card {
    transition: none;
  }
  .gl__stack {
    animation: none !important;
    opacity: 1;
  }
}
</style>
