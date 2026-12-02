<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useEvent } from '@/composables/useEvent'
import { motionScale } from '@/composables/useMotionScale'
import { useMusic } from '@/composables/useMusic'
import { usePreview } from '@/composables/usePreview'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useScrollLock } from '@/composables/useScrollLock'
import { dateParts } from '@/services/dateFormatService'
import { motionTime, starShower } from '@/services/effectsService'
import type { ResolvedSection } from '@/types/event'

/**
 * Portada de sobre vaquero (`sobre-vaquero`). Cerrada: un sobre rosa en acuarela sobre el
 * estampado de la página, con la frase de la portada en la solapa y la foto de la festejada
 * en un marco de papel, medio encimada en una esquina, con un sombrero rosa clavado. Debajo,
 * "Toca el sobre". Al tocar empieza la música, la solapa se abre, el sobre baja y se va, y
 * entran el sombrero (que cae y se mece), el nombre en manuscrita, la edad, la foto en su
 * marco, la fecha y los adornos (botas, herraduras, moños y el caballito mecedor). Mientras
 * está cerrada la página no hace scroll. Cerrado, un moño sella la solapa, unas estrellitas
 * titilan alrededor y cada tanto el sobre se sacude para que lo toquen. Con el efecto
 * `star-burst` (estallido_estrellas), al abrirlo salen volando estrellas de sheriff, moños,
 * sombreros, herraduras y botas. Con "menos movimiento" (o en la vista previa) ya aparece
 * abierta y quieta. Solo transform y opacity. Sirve en cualquier tema: los colores salen de
 * la paleta.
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
const horse = computed(() => art('caballito-mecedor.svg'))
const has = (effect: string) => !!props.section.effects?.includes(effect)
// El estallido es de un solo disparo: nace al tocar el sobre y reparte los dibujos.
const burst = ref<ReturnType<typeof starShower>>([])
const burstArt = computed(() =>
  [star.value, bow.value, hat.value, star.value, shoe.value, boot.value].filter(
    (u): u is string => !!u,
  ),
)
// Estrellitas alrededor del sobre cerrado: posición (% del sobre), tamaño y retraso.
const TWINKLES = [
  { x: -8, y: -14, s: 1.1, d: 0 },
  { x: 104, y: -6, s: 0.8, d: 0.7 },
  { x: -6, y: 92, s: 0.75, d: 1.3 },
  { x: 46, y: -22, s: 0.65, d: 1.9 },
]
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
  if (has('star-burst')) burst.value = starShower(props.section.id, 26)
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
        <img v-if="bow" :src="bow" alt="" class="hr__seal" />
        <img
          v-for="(t, i) in star ? TWINKLES : []"
          :key="i"
          :src="star!"
          alt=""
          class="hr__twinkle"
          :style="{
            left: `${t.x}%`,
            top: `${t.y}%`,
            width: `${t.s * 1.6}rem`,
            animationDelay: motionTime(t.d),
          }"
        />
        <figure class="hr__polaroid hr__polaroid--closed">
          <img v-if="photo" :src="photo" alt="" class="hr__photo fx-photo" decoding="async" />
          <img v-if="hat" :src="hat" alt="" class="hr__pin" />
        </figure>
      </div>
      <p class="hr__tap" data-text="button">{{ button }}</p>
    </div>

    <div v-else class="hr__open">
      <div v-if="hat" class="hr__hat-drop"><img :src="hat" alt="" class="hr__hat" /></div>
      <p v-if="section.text" class="hr__kicker hr__in" style="--i: 1" data-text="text">
        {{ section.text }}
      </p>
      <div class="hr__name-wrap hr__in" style="--i: 2">
        <h1 class="hr__name" data-text="name">{{ name }}</h1>
        <span class="hr__spark hr__spark--a" aria-hidden="true" />
        <span class="hr__spark hr__spark--b" aria-hidden="true" />
        <span class="hr__spark hr__spark--c" aria-hidden="true" />
      </div>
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
      <span v-if="horse" class="hr__horse"><img :src="horse" alt="" class="hr__horse-img" /></span>
    </div>

    <!-- El estallido de estrellas, moños y sombreros que sale del sobre al abrirlo. -->
    <div v-if="burst.length && burstArt.length" class="fx-burst hr__burst" aria-hidden="true">
      <img
        v-for="(b, i) in burst"
        :key="i"
        :src="burstArt[i % burstArt.length]"
        alt=""
        class="fx-burst__star"
        draggable="false"
        :style="{
          left: `${50 + b.x}%`,
          width: `${(b.size * 1.35).toFixed(2)}rem`,
          '--fx-dx': `${b.dx}cqi`,
          '--fx-dy': `${b.dy}cqi`,
          '--fx-turn': `${Math.round(b.turn / 3)}deg`,
          animationDelay: motionTime(b.delay + 0.45),
          animationDuration: motionTime(b.duration + 0.6),
        }"
      />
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
.hr--closed .hr__env {
  animation: hr-wiggle calc(4s * var(--motion-scale)) ease-in-out calc(1.6s * var(--motion-scale)) infinite;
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
/* El moño que sella la solapa: se suelta al abrir. */
.hr__seal {
  position: absolute;
  left: 50%;
  top: 62%;
  width: 21%;
  translate: -50% -50%;
  z-index: 3;
}
.hr--opening .hr__seal {
  animation: hr-seal-off calc(0.35s * var(--motion-scale)) ease-in forwards;
}
.hr__twinkle {
  position: absolute;
  z-index: 1;
  translate: -50% -50%;
  animation: hr-twinkle calc(2.4s * var(--motion-scale)) ease-in-out infinite;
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
  padding: 3.4rem 1.2rem 6.4rem;
  text-align: center;
}
.hr__hat-drop {
  width: min(52cqi, 15rem);
  animation: hr-hat-drop calc(1s * var(--motion-scale)) cubic-bezier(0.3, 1.35, 0.5, 1) both;
}
.hr__hat {
  display: block;
  width: 100%;
  transform-origin: 50% 90%;
  animation: hr-sway calc(5s * var(--motion-scale)) ease-in-out calc(1s * var(--motion-scale)) infinite;
}
.hr__name-wrap {
  position: relative;
}
/* Destellos de cuatro puntas alrededor del nombre: solo cambian escala y opacidad. */
.hr__spark {
  position: absolute;
  width: 1rem;
  aspect-ratio: 1;
  background: var(--color-oro, var(--color-accent));
  clip-path: polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%);
  animation: hr-spark calc(2.2s * var(--motion-scale)) ease-in-out infinite;
}
.hr__spark--a {
  left: -0.6rem;
  top: 10%;
}
.hr__spark--b {
  right: -0.4rem;
  top: -4%;
  width: 0.75rem;
  animation-delay: calc(0.8s * var(--motion-scale));
}
.hr__spark--c {
  right: 8%;
  bottom: -2%;
  width: 0.6rem;
  animation-delay: calc(1.5s * var(--motion-scale));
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
  left: 3%;
  top: 4.4rem;
  width: clamp(2.6rem, 13cqi, 3.8rem);
  rotate: -12deg;
  animation: hr-bob calc(4.2s * var(--motion-scale)) ease-in-out infinite;
}
.hr__horse {
  position: absolute;
  left: 3%;
  bottom: 1rem;
  width: clamp(4.4rem, 21cqi, 6rem);
  animation: hr-in calc(0.9s * var(--motion-scale)) calc(1s * var(--motion-scale)) both;
}
.hr__horse-img {
  display: block;
  width: 100%;
  height: auto;
  transform-origin: 50% 96%;
  transform: translateZ(0);
  animation: hr-rock calc(1.7s * var(--motion-scale)) ease-in-out infinite alternate;
}
.hr__burst {
  --fx-burst-y: 46%;
}
.hr__deco--shoe {
  right: 3%;
  top: 4rem;
  width: clamp(2.6rem, 13cqi, 4rem);
  rotate: 16deg;
  transform-origin: 50% 0;
  animation: hr-bob calc(3.6s * var(--motion-scale)) ease-in-out calc(-1.2s * var(--motion-scale)) infinite;
}
.hr__deco--bow {
  right: 5%;
  bottom: 1.6rem;
  width: clamp(3rem, 15cqi, 4.4rem);
  rotate: -10deg;
  animation: hr-bob calc(3.2s * var(--motion-scale)) ease-in-out calc(-0.6s * var(--motion-scale)) infinite;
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
@keyframes hr-wiggle {
  0%,
  78%,
  100% {
    transform: rotate(0deg);
  }
  82% {
    transform: rotate(-2.4deg) scale(1.02);
  }
  86% {
    transform: rotate(2.2deg) scale(1.02);
  }
  90% {
    transform: rotate(-1.4deg);
  }
  94% {
    transform: rotate(0.8deg);
  }
}
@keyframes hr-seal-off {
  to {
    opacity: 0;
    transform: translateY(-0.6rem) scale(1.3);
  }
}
@keyframes hr-twinkle {
  0%,
  100% {
    opacity: 0.25;
    transform: scale(0.6) rotate(0deg);
  }
  50% {
    opacity: 1;
    transform: scale(1) rotate(18deg);
  }
}
@keyframes hr-spark {
  0%,
  100% {
    opacity: 0;
    transform: scale(0.3);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
}
@keyframes hr-hat-drop {
  from {
    opacity: 0;
    transform: translateY(-14rem) rotate(-18deg);
  }
  60% {
    opacity: 1;
  }
}
@keyframes hr-bob {
  0%,
  100% {
    transform: translateY(0) rotate(-4deg);
  }
  50% {
    transform: translateY(-0.35rem) rotate(4deg);
  }
}
@keyframes hr-rock {
  from {
    transform: translateZ(0) rotate(-7deg);
  }
  to {
    transform: translateZ(0) rotate(7deg);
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
  .hr__hat,
  .hr__hat-drop,
  .hr--closed .hr__env,
  .hr__twinkle,
  .hr__deco,
  .hr__horse,
  .hr__horse-img {
    animation: none;
  }
  .hr__spark {
    animation: none;
    opacity: 0.8;
  }
  .hr__in {
    animation: none;
  }
}
</style>
