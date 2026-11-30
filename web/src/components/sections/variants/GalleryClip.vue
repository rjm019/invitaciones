<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import FxText from '@/components/ui/FxText.vue'
import PhotoViewer from '@/components/ui/PhotoViewer.vue'
import { useEvent } from '@/composables/useEvent'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { vReveal } from '@/directives/reveal'
import { decorOr } from '@/services/decorService'
import { galleryItems } from '@/services/galleryService'
import type { ResolvedSection } from '@/types/event'

/**
 * Galería de polaroids con clip ("clip"): las fotos en fila, cada una en su polaroid de papel con
 * un clip dorado (ranura `clip`, `imagen_clip`; sin ella, `clip.svg`), apenas giradas y alternando
 * (× `--tilt-scale`), con su pie en caligrafía en el margen. Se deslizan de lado con el dedo (el
 * scroll del navegador, con imán en cada foto); flechas y puntos para quien no desliza; al tocar
 * una foto se abre el visor a pantalla completa. Con `piezas_caen` las polaroids caen una a una.
 * Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { resolveAsset } = useEvent()
const reduced = useReducedMotion()

const title = computed(() => props.section.title ?? null)
const photos = computed(() => galleryItems(props.section.photos, resolveAsset.value))
const clip = computed(() => decorOr(props.section.decor, 'clip', resolveAsset.value('clip.svg')))
const current = ref(0)
const opened = ref<number | null>(null)

const track = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null
function observeSlides() {
  observer?.disconnect()
  if (!track.value || typeof IntersectionObserver === 'undefined') return
  // La foto que pasa por el centro es la actual (para los puntos), aunque se vean varias.
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) current.value = Number((entry.target as HTMLElement).dataset.index)
      }
    },
    { root: track.value, rootMargin: '0px -49% 0px -49%', threshold: 0 },
  )
  for (const slide of track.value.querySelectorAll('[data-index]')) observer.observe(slide)
}
onMounted(observeSlides)
// En el gestor las fotos cambian sin volver a montar la sección.
watch(
  () => photos.value.length,
  () => nextTick(observeSlides),
)
onBeforeUnmount(() => observer?.disconnect())

function go(index: number) {
  const slide = track.value?.querySelector<HTMLElement>(`[data-index="${index}"]`)
  if (!track.value || !slide) return
  track.value.scrollTo({
    left: slide.offsetLeft - (track.value.clientWidth - slide.clientWidth) / 2,
    behavior: reduced.value ? 'auto' : 'smooth',
  })
}
</script>

<template>
  <div class="gc">
    <h2 v-if="title" class="gc__title" data-text="title"><FxText :text="title" :effects="section.effects" /></h2>
    <p v-if="section.subtitle" class="gc__subtitle" data-text="subtitle">{{ section.subtitle }}</p>

    <div ref="track" class="gc__track" tabindex="0" aria-label="Fotos; desliza de lado">
      <figure
        v-for="(photo, i) in photos"
        :key="photo.src"
        class="gc__slide"
        :data-index="i"
        :style="{ '--gc-ratio': photo.ratio }"
      >
        <div
          v-reveal="section.effects.includes('drop-in')"
          class="gc__drop"
          data-fx-drop
          :style="{ '--fx-delay': `${(i % 3) * 0.22}s` }"
        >
          <div class="gc__polaroid">
            <img v-if="clip" :src="clip" alt="" class="gc__clip" draggable="false" loading="lazy" />
            <button
              type="button"
              class="gc__open"
              :aria-label="photo.caption || `Ver foto ${i + 1}`"
              @click="opened = i"
            >
              <img
                :src="photo.src"
                :srcset="photo.srcset"
                :sizes="photo.srcset ? '(min-width: 34rem) 24rem, 72vw' : undefined"
                :alt="photo.caption"
                class="gc__img fx-photo"
                loading="lazy"
                decoding="async"
              />
            </button>
            <figcaption v-if="photo.caption" class="gc__caption" data-text="caption">
              {{ photo.caption }}
            </figcaption>
          </div>
        </div>
      </figure>
    </div>

    <div v-if="photos.length > 1" class="gc__nav">
      <button
        type="button"
        class="gc__arrow"
        aria-label="Foto anterior"
        :disabled="current === 0"
        @click="go(current - 1)"
      >
        <AppIcon name="chevron-left" />
      </button>
      <span class="gc__dots" aria-hidden="true">
        <span
          v-for="(photo, i) in photos"
          :key="photo.src"
          class="gc__dot"
          :class="{ 'is-current': i === current }"
        />
      </span>
      <button
        type="button"
        class="gc__arrow"
        aria-label="Foto siguiente"
        :disabled="current === photos.length - 1"
        @click="go(current + 1)"
      >
        <AppIcon name="chevron-right" />
      </button>
    </div>

    <PhotoViewer v-model:index="opened" :photos="photos" @close="opened = null" />
  </div>
</template>

<style scoped>
.gc {
  --gc-gold: var(--color-oro-claro, var(--color-oro, var(--color-accent)));
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 0.8rem;
  max-width: 40rem;
  margin: 0 auto;
  padding-block: 0.4rem;
  text-align: center;
  color: var(--color-text);
}
.gc__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.5rem, 13cqi, 3.4rem) * var(--t-title-size, 1));
  line-height: 1.15;
  color: var(--t-title-color, var(--color-primary));
}
.gc__subtitle {
  margin: 0;
  max-width: 20rem;
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.76rem * var(--t-subtitle-size, 1));
  line-height: 1.8;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--color-text));
}
/* La fila: scroll del navegador con imán; el relleno deja sitio al clip, al giro y a la sombra. */
.gc__track {
  --gc-h: min(52svh, 22rem);
  display: flex;
  align-items: center;
  gap: 1.3rem;
  /* de orilla a orilla de la sección: las vecinas se asoman sin un corte antes del borde */
  width: calc(100% + 2 * var(--section-padding-inline, 1rem));
  padding: 2.2rem 13cqi 2.4rem;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}
.gc__track::-webkit-scrollbar {
  display: none;
}
.gc__track:focus-visible {
  outline: 2px solid var(--gc-gold);
  outline-offset: -2px;
}
.gc__slide {
  /* Todas las fotos del mismo alto, cada una con su forma; ninguna más ancha que el carrusel. */
  --gc-w: min(74cqi, calc(var(--gc-h) * var(--gc-ratio) + 1.3rem));
  /* lo que le falta a una foto de la orilla para quedar al centro */
  --gc-edge: max(0px, calc(37cqi + var(--section-padding-inline, 1rem) - var(--gc-w) / 2));
  flex: none;
  width: var(--gc-w);
  margin: 0;
  scroll-snap-align: center;
}
.gc__slide:first-child {
  margin-left: var(--gc-edge);
}
.gc__slide:last-child {
  margin-right: var(--gc-edge);
}
.gc__polaroid {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  padding: 0.65rem;
  color: var(--color-text);
  background:
    url('@/themes/_shared/assets/papel-algodon.webp') center / 14rem,
    var(--color-paper, var(--color-surface));
  background-blend-mode: soft-light;
  box-shadow:
    0 2px 3px rgb(20 0 4 / 0.3),
    0 18px 22px -12px rgb(20 0 4 / 0.65);
  transform: rotate(calc(-3deg * var(--tilt-scale, 1)));
}
.gc__slide:nth-child(even) .gc__polaroid {
  transform: rotate(calc(2.6deg * var(--tilt-scale, 1)));
}
.gc__clip {
  position: absolute;
  top: -1.4rem;
  right: 1.4rem;
  z-index: 1;
  width: 1.45rem;
  height: auto;
  transform: rotate(calc(9deg * var(--tilt-scale, 1)));
  filter: drop-shadow(1px 2px 2px rgb(20 0 4 / 0.35));
  pointer-events: none;
}
.gc__slide:nth-child(even) .gc__clip {
  right: auto;
  left: 1.4rem;
  transform: rotate(calc(-10deg * var(--tilt-scale, 1)));
}
.gc__open {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: color-mix(in srgb, var(--color-text) 12%, transparent);
  cursor: zoom-in;
}
.gc__open:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 3px;
}
.gc__img {
  display: block;
  width: 100%;
  aspect-ratio: var(--gc-ratio);
  object-fit: cover;
}
/* El margen de abajo de la polaroid: el pie, o solo papel. */
.gc__polaroid:not(:has(figcaption)) {
  padding-bottom: 2.4rem;
}
.gc__caption {
  padding: 0.5rem 0.2rem 0.1rem;
  font-family: var(--t-caption-font, var(--font-script));
  font-size: calc(1.55rem * var(--t-caption-size, 1));
  line-height: 1.2;
  overflow-wrap: anywhere;
  color: var(--t-caption-color, var(--color-primary));
}
.gc__nav {
  display: flex;
  align-items: center;
  gap: 0.9rem;
}
.gc__arrow {
  display: grid;
  place-items: center;
  width: 2.4rem;
  height: 2.4rem;
  border: 1px solid color-mix(in srgb, var(--gc-gold) 70%, transparent);
  border-radius: 50%;
  background: transparent;
  color: var(--gc-gold);
  cursor: pointer;
}
.gc__arrow:disabled {
  opacity: 0.35;
  cursor: default;
}
.gc__arrow :deep(.app-icon) {
  width: 0.9rem;
  height: 0.9rem;
}
.gc__arrow:focus-visible {
  outline: 2px solid var(--gc-gold);
  outline-offset: 2px;
}
.gc__dots {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.45rem;
  max-width: 12rem;
}
.gc__dot {
  width: 0.45rem;
  height: 0.45rem;
  border: 1px solid var(--gc-gold);
  border-radius: 50%;
  transition: transform calc(0.3s * var(--motion-scale)) ease-out;
}
.gc__dot.is-current {
  background: var(--gc-gold);
  transform: scale(1.35);
}
/* En pantallas anchas las vecinas se desvanecen en las orillas en lugar de cortarse. */
@media (min-width: 48rem) {
  .gc__track {
    -webkit-mask-image: linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent);
    mask-image: linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent);
  }
}
@media (prefers-reduced-motion: reduce) {
  .gc__dot {
    transition: none;
  }
}
</style>
