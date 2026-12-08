<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import HeroPoolFloat from './HeroPoolFloat.vue'
import { useEvent } from '@/composables/useEvent'
import { motionScale } from '@/composables/useMotionScale'
import { useMusic } from '@/composables/useMusic'
import { usePointerLayers } from '@/composables/usePointerLayers'
import { usePreview } from '@/composables/usePreview'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useScrollLock } from '@/composables/useScrollLock'
import { decorOr } from '@/services/decorService'
import { motionTime } from '@/services/effectsService'
import type { ResolvedSection } from '@/types/event'

/**
 * Portada de sobre de alberca (`sobre-alberca`). Cerrada: sobre una mesa de mármol, un sobre
 * rosa apaisado cuya solapa curva trae impresa la fiesta (palmeras, destellos, la alberca, la
 * pelota, el flamenco, el nombre y «cumple N») y la cierra un sello de lacre rosa con la
 * inicial. Arriba, chico, va el título de la portada. La foto (`imagen_foto_sobre`, o la de la
 * portada) va redonda en un aro de flotador, medio encimada en la esquina de abajo a la derecha,
 * como en `sobre-vaquero`; los lentes, abajo a la izquierda. Alrededor, con aire, hay sombrilla,
 * bebida, flor, esmalte, toallas, concha y estrella de mar, en capas que siguen al dedo o al
 * cursor (`usePointerLayers`). El sobre también va en capas (interior, foto de adentro, bolsillo
 * y solapa) para que, al tocar, la foto se guarde en él: empieza la música, el sello salta, la
 * solapa se abre, la foto vuela a la boca del sobre y se mete, la solapa se cierra, el sello
 * vuelve y entra la portada abierta de `flotador` con sus detalles de playa. Con "menos
 * movimiento" (o en la vista previa) ya aparece abierta. Solo transform, opacity y
 * translate/rotate/scale. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const music = useMusic()
const reduced = useReducedMotion()
const preview = usePreview()

type Phase = 'closed' | 'opening' | 'open'
const phase = ref<Phase>(
  preview.value
    ? preview.value.envelopeOpen
      ? 'open'
      : 'closed'
    : reduced.value
      ? 'open'
      : 'closed',
)
useScrollLock(() => phase.value !== 'open')

const name = computed(
  () => event.value.celebrant.short_name || event.value.celebrant.full_name || event.value.title,
)
const initial = computed(() => name.value.trim().charAt(0).toUpperCase())
const age = computed(() => props.section.subtitle || event.value.subtitle || '')
// «Cumple 5» → el número va grande; sin número, la frase va tal cual.
const years = computed(() => age.value.match(/\d+/)?.[0] ?? '')
const button = computed(() => props.section.button ?? 'Toca el sobre')
const title = computed(() => props.section.title ?? '')
const root = ref<HTMLElement | null>(null)
usePointerLayers(root)
// La foto que asoma del sobre (`imagen_foto_sobre`); sin ella, la de la portada.
const photo = computed(
  () =>
    decorOr(props.section.decor ?? {}, 'envelope_photo', null) ??
    resolveAsset.value(props.section.image ?? null),
)
const art = (file: string) => resolveAsset.value(file) ?? ''

// Destellos de la solapa: posición en %, tamaño en cqi, color y retraso.
const SPARKS = [
  { x: 27, y: 14, s: 4.2, c: 'aqua', d: 0 },
  { x: 29, y: 52, s: 6.5, c: 'pink', d: 0.6 },
  { x: 38, y: 67, s: 3.2, c: 'aqua', d: 1.2 },
  { x: 48, y: 63, s: 2.6, c: 'sun', d: 0.3 },
  { x: 71, y: 8, s: 3.6, c: 'sun', d: 0.9 },
  { x: 74, y: 22, s: 3.4, c: 'pink', d: 1.5 },
  { x: 73, y: 43, s: 2.8, c: 'aqua', d: 0.2 },
  { x: 70, y: 68, s: 3, c: 'sun', d: 1.1 },
]
// El contorno de la solapa, de la orilla de arriba a la punta redonda del centro.
const FLAP = 'M0 0H1200V270C1180 400 1000 435 820 480C720 505 660 540 600 540S480 505 380 480C200 435 20 400 0 270Z'

const timers: ReturnType<typeof setTimeout>[] = []
function open() {
  if (phase.value !== 'closed') return
  void music?.play() // dentro del toque: así iOS sí deja sonar
  if (reduced.value) {
    phase.value = 'open'
    return
  }
  phase.value = 'opening'
  timers.push(setTimeout(() => (phase.value = 'open'), 2750 * motionScale()))
}
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <HeroPoolFloat v-if="phase === 'open'" :section="section" opened beach />
  <div
    v-else
    ref="root"
    class="pe"
    :class="`pe--${phase}`"
    role="button"
    tabindex="0"
    :aria-label="button"
    @click="open"
    @keydown.enter.prevent="open"
    @keydown.space.prevent="open"
  >
    <!-- Cada capa se mueve con el dedo según su profundidad (--d). -->
    <span class="pe__layer pe__layer--flower" style="--d: -0.7"><img :src="art('flor-tropical.svg')" alt="" class="pe__prop" /></span>
    <span class="pe__layer pe__layer--polish" style="--d: -0.5"><img :src="art('esmalte.svg')" alt="" class="pe__prop" /></span>
    <span class="pe__layer pe__layer--umbrella" style="--d: -0.9"><img :src="art('sombrilla.svg')" alt="" class="pe__prop" /></span>
    <span class="pe__layer pe__layer--drink" style="--d: -0.8"><img :src="art('coco-bebida.svg')" alt="" class="pe__prop" /></span>
    <span class="pe__layer pe__layer--towels" style="--d: -0.6"><img :src="art('toallas-flor.svg')" alt="" class="pe__prop" /></span>
    <span class="pe__layer pe__layer--star" style="--d: -0.4"><img :src="art('estrella-mar.svg')" alt="" class="pe__prop" /></span>
    <span class="pe__layer pe__layer--shell" style="--d: -0.3"><img :src="art('concha.svg')" alt="" class="pe__prop" /></span>

    <h1 v-if="title" class="pe__kicker" data-text="title">{{ title }}</h1>

    <div class="pe__stage">
      <span class="pe__layer pe__layer--env" style="--d: 0.35">
      <div class="pe__env">
        <img :src="art('pelota-playa.svg')" alt="" class="pe__ball" />
        <!-- Capas del sobre: interior, la foto que se guarda, el bolsillo y la solapa. -->
        <span class="pe__back" aria-hidden="true" />
        <figure v-if="photo" class="pe__round pe__round--inside" aria-hidden="true">
          <span class="pe__crop"><img :src="photo" alt="" class="pe__img fx-photo" decoding="async" /></span>
        </figure>
        <span class="pe__body">
          <svg viewBox="0 0 1200 780" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="pe-paper" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="780">
                <stop offset="0" stop-color="#ffbbd8" />
                <stop offset="1" stop-color="#ffa6cd" />
              </linearGradient>
            </defs>
            <path fill="url(#pe-paper)" d="M0 40 520 450 0 780Z" />
            <path fill="url(#pe-paper)" d="M1200 40 680 450 1200 780Z" />
            <path class="pe__bottom" d="M0 780 520 415Q600 365 680 415L1200 780Z" />
            <path class="pe__fold" d="M8 776 520 415Q600 365 680 415L1192 776" />
          </svg>
        </span>

        <div class="pe__flap">
          <svg viewBox="0 0 1200 552" aria-hidden="true">
            <defs>
              <clipPath id="pe-flap"><path :d="FLAP" /></clipPath>
              <pattern id="pe-water" width="92" height="64" patternUnits="userSpaceOnUse">
                <rect class="pe__water" width="92" height="64" />
                <path
                  class="pe__caustic"
                  d="M0 32q14-26 40-22t26 24-22 26T0 32Zm66 2q8-12 26-2M44 60q10 10 4 14"
                />
              </pattern>
            </defs>
            <path class="pe__flap-shadow" :d="FLAP" transform="translate(0 12)" />
            <g clip-path="url(#pe-flap)">
              <rect class="pe__sheet" width="1200" height="552" />
              <image :href="art('palmera.svg')" x="-62" y="6" width="320" height="590" />
              <g transform="translate(1200 0) scale(-1 1)">
                <image :href="art('palmera.svg')" x="-62" y="6" width="320" height="590" />
              </g>
              <g transform="translate(0 -30)">
                <path class="pe__sand" d="M-10 262C150 420 330 440 470 410S760 400 900 405 1130 340 1210 240V600H-10Z" />
              <path d="M-10 286C150 440 330 462 470 432S760 420 900 426 1130 366 1210 266V600H-10Z" fill="url(#pe-water)" />
              <path class="pe__foam" d="M-10 286C150 440 330 462 470 432S760 420 900 426 1130 366 1210 266" />
              </g>
              <image :href="art('pelota-playa.svg')" x="250" y="318" width="160" height="160" />
              <image :href="art('flamenco-inflable.svg')" x="925" y="205" width="255" height="255" />
            </g>
            <path class="pe__rim" :d="FLAP" />
          </svg>
          <span
            v-for="(s, i) in SPARKS"
            :key="i"
            class="pe__spark"
            :class="`pe__spark--${s.c}`"
            :style="{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.s}cqi`, animationDelay: motionTime(s.d) }"
            aria-hidden="true"
          />
          <p class="pe__title">
            <span class="pe__name">{{ name }}</span>
            <span v-if="years" class="pe__age" data-text="subtitle">
              <span class="pe__verb">cumple</span><span class="pe__years">{{ years }}</span>
            </span>
            <span v-else-if="age" class="pe__age" data-text="subtitle">{{ age }}</span>
          </p>
        </div>

        <span class="pe__seal" aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <path
              class="pe__wax"
              d="M50 3c9 0 12 8 20 10s17 1 21 10-2 15 1 24 8 15 3 24-14 7-20 14-9 13-19 12-13-7-22-6-18 3-23-6 1-15-3-23S-1 49 5 40s12-6 15-15 3-17 13-19 9-3 17-3Z"
            />
            <circle class="pe__wax-ring" cx="50" cy="50" r="31" />
          </svg>
          <span class="pe__initial">{{ initial }}</span>
        </span>
        <img :src="art('lentes-corazon.svg')" alt="" class="pe__glasses" />
        <!-- La foto, redonda en un aro de flotador, medio encimada en la esquina. -->
        <figure v-if="photo" class="pe__round pe__round--corner">
          <span class="pe__crop"><img :src="photo" :alt="name" class="pe__img fx-photo" decoding="async" /></span>
        </figure>
      </div>
      </span>
    </div>

    <p class="pe__tap" data-text="button">{{ button }}</p>
  </div>
</template>

<style scoped>
.pe {
  --pe-pink: var(--color-primary, #ef4f96);
  --pe-deep: var(--color-primary-strong, #c72b73);
  --pe-agua: var(--color-agua, #52c3cf);
  --pe-sun: #ffcf4d;
  container-type: inline-size;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: clamp(1.8rem, 5svh, 3rem);
  min-height: 100svh;
  padding: clamp(2.6rem, 7svh, 4rem) 0 clamp(3.4rem, 9svh, 5rem);
  overflow: hidden;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  /* Mármol blanco con vetas tenues. */
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='420' height='420' fill='none' stroke='%23c9b3bd' stroke-linecap='round'%3E%3Cpath opacity='.45' stroke-width='1.6' d='M-10 60C70 90 90 40 160 92s60 110 150 112 80 70 130 74'/%3E%3Cpath opacity='.28' stroke-width='.9' d='M160 92c20-40 70-30 96-92M310 204c-40 40-20 90-96 120s-60 80-130 106M60 74c-10 50-50 60-66 118M340 440c-10-50 30-70 90-90'/%3E%3C/svg%3E")
      0 0 / 26rem 26rem,
    radial-gradient(120% 80% at 20% 10%, #fff, transparent 60%),
    linear-gradient(160deg, #fdf8f9, #f6eaef 55%, #fcf6f7);
}
.pe__stage {
  --pe-w: min(82cqi, 30rem, 60svh);
  display: flex;
  flex-direction: column;
  align-items: center;
  width: var(--pe-w);
  /* Corrido a la izquierda y con espacio abajo: la foto sobresale por la esquina. */
  margin-right: 7cqi;
  padding: calc(var(--pe-w) * 0.1) 0 calc(var(--pe-w) * 0.15);
}
/* Las capas: cada una se corre con el dedo según su profundidad (--d; negativa, al revés). */
.pe__layer {
  translate: calc(var(--px, 0) * var(--d) * 0.9rem) calc(var(--py, 0) * var(--d) * 0.6rem);
}
.pe__layer--env {
  position: relative;
  z-index: 2;
  display: block;
  width: 100%;
}
/* El título de la portada, arriba, con destellos a los lados. */
.pe__kicker {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(1.3rem, 5.8cqi, 1.9rem) * var(--t-title-size, 1));
  line-height: 1.25;
  color: var(--t-title-color, var(--pe-deep));
}
.pe__kicker::before,
.pe__kicker::after {
  content: '';
  width: 0.5rem;
  aspect-ratio: 1;
  background: var(--pe-agua);
  clip-path: polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%);
}
.pe__kicker::after {
  background: var(--pe-sun);
}
/*
 * La foto redonda en un aro de flotador (gajos rosa y blanco). Afuera va medio encimada en la
 * esquina; la copia de adentro espera en la boca del sobre, invisible, y aparece cuando la de
 * afuera llega a ese lugar, para meterse detrás del bolsillo.
 */
.pe__round {
  position: absolute;
  width: 40%;
  margin: 0;
  padding: 3.4%;
  border-radius: 50%;
  background: repeating-conic-gradient(var(--pe-pink) 0 30deg, #fff 30deg 60deg);
  box-shadow:
    0 0 0 0.12rem #fff,
    0 0.5rem 1rem rgb(120 30 80 / 0.28);
}
.pe__round--corner {
  right: -12%;
  bottom: -26%;
  z-index: 6;
  rotate: 6deg;
}
.pe__round--inside {
  left: 30%;
  top: -20%;
  z-index: 2;
  opacity: 0;
}
.pe__crop {
  display: block;
  overflow: hidden;
  border-radius: 50%;
  box-shadow: 0 0 0 0.16rem #fff;
}
.pe__img {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  object-position: 46% 56%;
  scale: 1.25;
  transform-origin: 46% 56%;
}
.pe__env {
  position: relative;
  z-index: 2;
  container-type: inline-size;
  width: 100%;
  aspect-ratio: 1200 / 780;
}
/* El interior del sobre (se ve cuando la solapa se abre) y su sombra en la mesa. */
.pe__back {
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: 0.5rem;
  background: linear-gradient(180deg, #f27bb2, #ff9cc7 60%);
  box-shadow: 0 1.1rem 1.6rem -0.5rem rgb(120 30 80 / 0.35);
}
/* El bolsillo: laterales y fondo, por encima de la foto de adentro. */
.pe__body {
  position: absolute;
  inset: 0;
  z-index: 3;
  overflow: hidden;
  border-radius: 0.5rem;
}
.pe__body svg {
  display: block;
  width: 100%;
  height: 100%;
}
.pe__bottom {
  fill: #ffa9ce;
}
.pe__fold {
  fill: none;
  stroke: rgb(255 255 255 / 0.65);
  stroke-width: 4;
}
.pe__flap {
  position: absolute;
  inset: 0 0 auto;
  z-index: 4;
  transform-origin: 50% 0;
}
.pe__flap svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}
.pe__flap-shadow {
  fill: rgb(150 30 90 / 0.18);
}
.pe__sheet {
  fill: #ffe1ee;
}
.pe__sand {
  fill: #ffd98a;
}
.pe__water {
  fill: var(--pe-agua);
}
.pe__caustic {
  fill: none;
  stroke: rgb(255 255 255 / 0.55);
  stroke-width: 5;
  stroke-linecap: round;
}
.pe__foam {
  fill: none;
  stroke: var(--pe-pink);
  stroke-width: 13;
}
.pe__rim {
  fill: none;
  stroke: #fff;
  stroke-width: 9;
}
.pe__title {
  position: absolute;
  left: 22%;
  right: 22%;
  top: 4%;
  display: grid;
  justify-items: center;
  margin: 0;
  line-height: 1;
}
.pe__name {
  font-family: var(--t-name-font, var(--font-script));
  font-size: 15cqi;
  line-height: 1.15;
  white-space: nowrap;
  color: var(--pe-pink);
  text-shadow:
    0 -0.04em 0 #ff9cc7,
    0 0.04em 0 var(--pe-deep),
    0 0.09em 0.12em rgb(150 20 90 / 0.3);
}
.pe__age {
  display: flex;
  align-items: center;
  gap: 2cqi;
  margin-top: -2.4cqi;
  font-family: var(--t-subtitle-font, var(--font-script));
  font-size: calc(7cqi * var(--t-subtitle-size, 1));
  color: var(--t-subtitle-color, var(--pe-deep));
}
.pe__verb {
  rotate: -4deg;
}
.pe__years {
  font-size: 2.7em;
  line-height: 0.9;
  color: #ff7ab5;
  -webkit-text-stroke: 0.5cqi var(--pe-deep);
  paint-order: stroke fill;
  text-shadow: 0 0.06em 0 var(--pe-deep);
}
.pe__spark {
  position: absolute;
  aspect-ratio: 1;
  translate: -50% -50%;
  clip-path: polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%);
  animation: pe-spark calc(2.4s * var(--motion-scale)) ease-in-out infinite;
}
.pe__spark--aqua {
  background: var(--pe-agua);
}
.pe__spark--pink {
  background: var(--pe-pink);
}
.pe__spark--sun {
  background: var(--pe-sun);
}
.pe__seal {
  position: absolute;
  left: 50%;
  top: 70%;
  z-index: 5;
  width: 23%;
  aspect-ratio: 1;
  translate: -50% -50%;
  container-type: inline-size;
  filter: drop-shadow(0 0.25rem 0.3rem rgb(120 20 80 / 0.38));
}
.pe__seal svg {
  display: block;
  width: 100%;
  height: 100%;
}
.pe__wax {
  fill: var(--pe-pink);
  stroke: #ff86bc;
  stroke-width: 2.5;
}
.pe__wax-ring {
  fill: color-mix(in srgb, var(--pe-pink) 88%, #fff);
  stroke: var(--pe-deep);
  stroke-width: 2.5;
  stroke-opacity: 0.6;
}
.pe__initial {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding-bottom: 8cqi;
  font-family: var(--t-name-font, var(--font-script));
  font-size: 42cqi;
  color: #ffc4de;
  text-shadow: 0 0.05em 0 var(--pe-deep);
}
.pe__ball {
  position: absolute;
  left: -2%;
  top: -17%;
  z-index: 0;
  width: 27%;
  animation: pe-bob calc(3.6s * var(--motion-scale)) ease-in-out infinite alternate;
}
.pe__glasses {
  position: absolute;
  left: -4%;
  bottom: -14%;
  z-index: 5;
  width: 36%;
  rotate: 10deg;
  filter: drop-shadow(0 0.4rem 0.4rem rgb(120 20 80 / 0.25));
}
.pe__layer--flower,
.pe__layer--polish,
.pe__layer--umbrella,
.pe__layer--drink,
.pe__layer--towels,
.pe__layer--star,
.pe__layer--shell {
  position: absolute;
  z-index: 0;
  pointer-events: none;
}
.pe__prop {
  display: block;
  width: 100%;
  height: auto;
  animation: pe-bob calc(4.4s * var(--motion-scale)) ease-in-out infinite alternate;
}
.pe__layer--flower {
  left: 5cqi;
  top: 1.2rem;
  width: min(12cqi, 3.6rem);
}
.pe__layer--polish {
  right: 7cqi;
  top: 1.4rem;
  width: min(7cqi, 2.2rem);
}
.pe__layer--polish .pe__prop {
  animation-delay: -1.4s;
}
.pe__layer--umbrella {
  left: max(-6cqi, -2rem);
  top: 27%;
  width: min(25cqi, 8rem);
}
.pe__layer--drink {
  right: 3cqi;
  top: 31%;
  width: min(15cqi, 4.8rem);
}
.pe__layer--drink .pe__prop {
  animation-delay: -1.6s;
}
.pe__layer--towels {
  left: 4cqi;
  bottom: 1.6rem;
  width: min(24cqi, 7.4rem);
}
.pe__layer--towels .pe__prop {
  animation-delay: -2s;
}
.pe__layer--star {
  right: 5cqi;
  bottom: 4.6rem;
  width: min(12cqi, 3.8rem);
}
.pe__layer--star .pe__prop {
  animation-delay: -2.4s;
}
.pe__layer--shell {
  right: 19cqi;
  bottom: 1.6rem;
  width: min(10cqi, 3.2rem);
}
.pe__layer--shell .pe__prop {
  animation-delay: -0.8s;
}
.pe__tap {
  position: relative;
  z-index: 3;
  margin: 0;
  padding: 0.7rem 1.6rem;
  border-radius: 999px;
  background: var(--pe-deep);
  box-shadow: 0 0.4rem 0.8rem rgb(150 20 90 / 0.3);
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-size: calc(0.9rem * var(--t-button-size, 1));
  color: var(--t-button-color, #fff);
  animation: pe-pulse calc(1.5s * var(--motion-scale)) ease-in-out infinite alternate;
}

/*
 * Apertura (2.75 s): el sello salta, la solapa se abre, la foto de la esquina vuela a la boca
 * del sobre, la de adentro toma su lugar y se mete detrás del bolsillo, la solapa se cierra, el
 * sello vuelve, el sobre late y todo se desvanece.
 */
.pe--opening .pe__seal {
  animation: pe-seal calc(2.3s * var(--motion-scale)) ease-in-out forwards;
}
.pe--opening .pe__flap {
  animation: pe-flap calc(1.85s * var(--motion-scale)) calc(0.25s * var(--motion-scale)) ease-in-out
    forwards;
}
.pe--opening .pe__round--corner {
  animation:
    pe-fly calc(0.6s * var(--motion-scale)) calc(0.6s * var(--motion-scale)) cubic-bezier(0.3, 0.9, 0.4, 1)
      forwards,
    pe-hide 0s calc(1.2s * var(--motion-scale)) forwards;
}
.pe--opening .pe__round--inside {
  animation: pe-tuck calc(0.5s * var(--motion-scale)) calc(1.2s * var(--motion-scale)) ease-in forwards;
}
.pe--opening .pe__env {
  animation: pe-beat calc(0.3s * var(--motion-scale)) calc(2.1s * var(--motion-scale)) ease-out;
}
.pe--opening {
  animation: pe-leave calc(0.4s * var(--motion-scale)) calc(2.35s * var(--motion-scale)) ease-in
    forwards;
}
.pe--opening .pe__tap {
  animation: pe-leave calc(0.3s * var(--motion-scale)) ease-in forwards;
}
@keyframes pe-seal {
  0% {
    opacity: 1;
    scale: 1;
    rotate: 0deg;
  }
  15%,
  86% {
    opacity: 0;
    scale: 1.5;
    rotate: 20deg;
  }
  94% {
    opacity: 1;
    scale: 0.9;
    rotate: -4deg;
  }
  100% {
    opacity: 1;
    scale: 1;
    rotate: 0deg;
  }
}
/* La solapa se dobla hacia arriba, espera abierta y se vuelve a cerrar. */
@keyframes pe-flap {
  0% {
    transform: scaleY(1);
  }
  24%,
  78% {
    transform: scaleY(0);
  }
  100% {
    transform: scaleY(1);
  }
}
/* De la esquina a la boca del sobre (el lugar de la copia de adentro), derecha. */
@keyframes pe-fly {
  to {
    translate: -105% -137.5%;
    rotate: 0deg;
  }
}
@keyframes pe-hide {
  to {
    opacity: 0;
  }
}
@keyframes pe-tuck {
  from {
    opacity: 1;
    translate: 0 0;
  }
  to {
    opacity: 1;
    translate: 0 46%;
  }
}
@keyframes pe-beat {
  50% {
    scale: 1.04;
  }
}
@keyframes pe-leave {
  to {
    opacity: 0;
  }
}
@keyframes pe-bob {
  from {
    translate: 0 0;
    rotate: -4deg;
  }
  to {
    translate: 0 -0.45rem;
    rotate: 4deg;
  }
}
@keyframes pe-spark {
  0%,
  100% {
    opacity: 0.45;
    scale: 0.7;
  }
  50% {
    opacity: 1;
    scale: 1.1;
  }
}
@keyframes pe-pulse {
  to {
    scale: 1.06;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pe__ball,
  .pe__prop,
  .pe__spark,
  .pe__tap {
    animation: none;
  }
}
</style>
