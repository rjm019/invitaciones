<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useEvent } from '@/composables/useEvent'
import { motionScale } from '@/composables/useMotionScale'
import { useMusic } from '@/composables/useMusic'
import { usePreview } from '@/composables/usePreview'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useScrollLock } from '@/composables/useScrollLock'
import { dateParts } from '@/services/dateFormatService'
import type { ResolvedSection } from '@/types/event'

/**
 * Portada de sobre vaquero (`sobre-vaquero`). Cerrada: un sobre rosa en acuarela sobre el
 * estampado de la página, con la frase de la portada en la solapa y la foto de la festejada
 * en un marco de papel, medio encimada en una esquina, con un sombrero rosa clavado. Debajo,
 * "Toca el sobre". Al tocar empieza la música, la solapa se abre, el sobre baja y se va, y
 * entran el sombrero (que cae y se mece), el nombre en manuscrita, la edad, la foto en su
 * marco, la fecha y los adornos (botas, herraduras y moños). Mientras está cerrada la página
 * no hace scroll. Con "menos movimiento" (o en la vista previa) ya aparece abierta y quieta.
 * Solo transform y opacity. Sirve en cualquier tema: los colores salen de la paleta.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const music = useMusic()
const reduced = useReducedMotion()
const preview = usePreview()

type Phase = 'closed' | 'opening' | 'open'
const phase = ref<Phase>(
  !reduced.value || !!preview.value ? (preview.value?.envelopeOpen ? 'open' : 'closed') : 'open',
)
useScrollLock(() => phase.value === 'closed' || phase.value === 'opening')

const name = computed(
  () => event.value.celebrant.short_name || event.value.celebrant.full_name || event.value.title,
)
const cover = computed(() => props.section.title ?? 'Acompañamos a celebrar')
const age = computed(() => props.section.subtitle || event.value.subtitle || '')
const button = computed(() => props.section.button ?? 'Toca el sobre')
const photo = computed(() => resolveAsset.value(props.section.image ?? null))
const art = (file: string) => resolveAsset.value(file)
const hat = computed(() => art('sombrero-rosa.svg'))
const boot = computed(() => art('bota-vaquera.svg'))
const shoe = computed(() => art('herradura-rosa.svg'))
const bow = computed(() => art('lazo-rosa.svg'))
const star = computed(() => art('estrella-sheriff.svg'))
const parts = computed(() =>
  event.value.starts_at ? dateParts(event.value.starts_at, event.value.timezone) : null,
)

const timers: ReturnType<typeof setTimeout>[] = []
function open() {
  if (phase.value !== 'closed') return
  void music?.play() // dentro del toque: así iOS sí deja sonar
  if (reduced.value) {
    phase.value = 'open'
    return
  }
  phase.value = 'opening'
  timers.push(setTimeout(() => (phase.value = 'open'), 1900 * motionScale()))
}
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <div class="hr" :class="`hr--${phase}`">
    <div
      v-if="phase !== 'open'"
      class="hr__closed"
      role="button"
      tabindex="0"
      :aria-label="button"
      @click="open"
      @keydown.enter.prevent="open"
      @keydown.space.prevent="open"
    >
      <div class="hr__env">
        <svg class="hr__body" viewBox="0 0 320 200" aria-hidden="true">
          <defs>
            <linearGradient id="hr-paper" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#f6b9c9" />
              <stop offset="1" stop-color="#ea93ab" />
            </linearGradient>
          </defs>
          <rect width="320" height="200" rx="6" fill="url(#hr-paper)" />
          <path d="M0 0 160 112 0 200Z" fill="#f3a9bc" />
          <path d="M320 0 160 112 320 200Z" fill="#f1a0b5" />
          <path d="M0 200 160 90 320 200Z" fill="#f7c0cf" />
          <path d="M0 200 160 90 320 200" fill="none" stroke="#d9728d" stroke-width="1.5" opacity=".5" />
        </svg>
        <div class="hr__flap">
          <div class="hr__flap-front">
            <span class="hr__cover" data-text="title">{{ cover }}</span>
          </div>
          <div class="hr__flap-back" />
        </div>
        <figure class="hr__polaroid hr__polaroid--closed">
          <img v-if="photo" :src="photo" alt="" class="hr__photo fx-photo" decoding="async" />
          <img v-if="hat" :src="hat" alt="" class="hr__pin" />
        </figure>
      </div>
      <p class="hr__tap" data-text="button">{{ button }}</p>
    </div>

    <div v-else class="hr__open">
      <img v-if="hat" :src="hat" alt="" class="hr__hat hr__in" style="--i: 0" />
      <p v-if="section.text" class="hr__kicker hr__in" style="--i: 1" data-text="text">
        {{ section.text }}
      </p>
      <h1 class="hr__name hr__in" style="--i: 2" data-text="name">{{ name }}</h1>
      <p v-if="age" class="hr__age hr__in" style="--i: 3" data-text="subtitle">
        <img v-if="star" :src="star" alt="" class="hr__age-star" />
        <span>{{ age }}</span>
        <img v-if="star" :src="star" alt="" class="hr__age-star" />
      </p>
      <figure v-if="photo" class="hr__polaroid hr__in" style="--i: 4">
        <img :src="photo" alt="" class="hr__photo fx-photo" decoding="async" />
        <img v-if="bow" :src="bow" alt="" class="hr__bow" />
      </figure>
      <p v-if="parts" class="hr__date hr__in" style="--i: 5" data-text="date">
        <span>{{ parts.weekday }}</span>
        <span class="hr__date-day">{{ parts.day }}</span>
        <span>{{ parts.month }}</span>
      </p>
      <img v-if="boot" :src="boot" alt="" class="hr__deco hr__deco--boot" />
      <img v-if="shoe" :src="shoe" alt="" class="hr__deco hr__deco--shoe" />
      <img v-if="bow" :src="bow" alt="" class="hr__deco hr__deco--bow" />
    </div>
  </div>
</template>

<style scoped>
.hr {
  container-type: inline-size;
  position: relative;
  min-height: 100svh;
  display: grid;
  place-items: center;
  overflow: hidden;
}
.hr__closed {
  display: grid;
  justify-items: center;
  gap: 2.2rem;
  width: 100%;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.hr__env {
  position: relative;
  width: min(86cqi, 28rem);
  aspect-ratio: 8 / 5;
  filter: drop-shadow(0 0.7rem 0.9rem color-mix(in srgb, var(--color-primary-strong) 32%, transparent));
  perspective: 60rem;
}
.hr--opening .hr__env {
  animation: hr-leave calc(0.8s * var(--motion-scale)) calc(1.05s * var(--motion-scale)) ease-in forwards;
}
.hr__body {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.hr__flap {
  position: absolute;
  inset: 0 0 auto;
  height: 62%;
  transform-origin: top center;
  transform-style: preserve-3d;
  z-index: 2;
}
.hr--opening .hr__flap {
  animation: hr-flap calc(0.9s * var(--motion-scale)) ease-in-out forwards;
}
.hr__flap-front,
.hr__flap-back {
  position: absolute;
  inset: 0;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.hr__flap-front {
  display: grid;
  place-items: start center;
  padding-top: 13%;
  background: linear-gradient(160deg, #f8c8d5, #ee9bb2);
}
.hr__flap-back {
  background: #fbdce4;
  transform: rotateX(180deg);
}
.hr__cover {
  max-width: 54%;
  text-align: center;
  font-family: var(--t-title-font, var(--font-caps));
  font-size: calc(clamp(0.8rem, 4.4cqi, 1.15rem) * var(--t-title-size, 1));
  letter-spacing: 0.06em;
  line-height: 1.25;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-primary-strong));
}
/* La foto, medio encimada en la esquina del sobre, con su sombrero clavado. */
.hr__polaroid {
  position: relative;
  margin: 0;
  padding: 0.45rem 0.45rem 0.45rem;
  background: #fffdf9;
  box-shadow: 0 0.5rem 1.1rem rgb(122 74 54 / 0.28);
}
.hr__polaroid--closed {
  position: absolute;
  right: -6%;
  bottom: -14%;
  width: 36%;
  rotate: 5deg;
  z-index: 3;
}
.hr__photo {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}
.hr__pin {
  position: absolute;
  left: -22%;
  top: -22%;
  width: 62%;
  rotate: -14deg;
}
.hr__tap {
  margin: 0;
  font-family: var(--t-button-font, var(--font-button));
  font-weight: 700;
  font-size: calc(1rem * var(--t-button-size, 1));
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--t-button-color, var(--color-primary-strong));
  animation: hr-pulse calc(1.8s * var(--motion-scale)) ease-in-out infinite;
}

/* Abierta. */
.hr__open {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 0.6rem;
  width: 100%;
  padding: 3rem 1.2rem 4.5rem;
  text-align: center;
}
.hr__hat {
  width: min(52cqi, 15rem);
  transform-origin: 50% 90%;
  animation: hr-sway calc(5s * var(--motion-scale)) ease-in-out infinite;
}
.hr__kicker {
  margin: 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(clamp(1rem, 4.6cqi, 1.3rem) * var(--t-text-size, 1));
  color: var(--t-text-color, var(--color-text));
}
.hr__name {
  margin: 0;
  font-family: var(--t-name-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(3.6rem, 21cqi, 6.4rem) * var(--t-name-size, 1));
  line-height: 1;
  color: var(--t-name-color, var(--color-primary-strong));
}
.hr__age {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin: 0;
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-size: calc(clamp(1.4rem, 7cqi, 2.2rem) * var(--t-subtitle-size, 1));
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--color-accent));
}
.hr__age-star {
  width: 1.3rem;
  height: 1.3rem;
}
.hr__open .hr__polaroid {
  width: min(62cqi, 17rem);
  margin-top: 0.8rem;
  rotate: -3deg;
}
.hr__bow {
  position: absolute;
  right: -12%;
  bottom: -9%;
  width: 34%;
  rotate: 12deg;
}
.hr__date {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  margin: 0.8rem 0 0;
  font-family: var(--t-date-font, var(--font-caps));
  font-size: calc(1.05rem * var(--t-date-size, 1));
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--t-date-color, var(--color-text));
}
.hr__date-day {
  font-size: 1.9em;
  color: var(--color-primary-strong);
}
.hr__deco {
  position: absolute;
  pointer-events: none;
}
.hr__deco--boot {
  left: 2%;
  bottom: 1.2rem;
  width: clamp(3.2rem, 17cqi, 5rem);
  rotate: -8deg;
}
.hr__deco--shoe {
  right: 3%;
  top: 4rem;
  width: clamp(2.6rem, 13cqi, 4rem);
  rotate: 16deg;
}
.hr__deco--bow {
  right: 5%;
  bottom: 1.6rem;
  width: clamp(3rem, 15cqi, 4.4rem);
  rotate: -10deg;
}
.hr__in {
  animation: hr-in calc(0.7s * var(--motion-scale)) calc(var(--i) * 0.16s * var(--motion-scale)) both
    cubic-bezier(0.2, 0.9, 0.3, 1.2);
}

@keyframes hr-flap {
  to {
    transform: rotateX(-180deg);
    z-index: 0;
  }
}
@keyframes hr-leave {
  to {
    transform: translateY(26%) scale(0.92);
    opacity: 0;
  }
}
@keyframes hr-pulse {
  50% {
    opacity: 0.55;
  }
}
@keyframes hr-sway {
  0%,
  100% {
    transform: rotate(-3deg);
  }
  50% {
    transform: rotate(3deg);
  }
}
@keyframes hr-in {
  from {
    opacity: 0;
    transform: translateY(1.4rem) scale(0.94);
  }
}
@media (prefers-reduced-motion: reduce) {
  .hr__tap,
  .hr__hat {
    animation: none;
  }
  .hr__in {
    animation: none;
  }
}
</style>
