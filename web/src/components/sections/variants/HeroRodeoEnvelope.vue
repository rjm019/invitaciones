<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useEvent } from '@/composables/useEvent'
import { motionScale } from '@/composables/useMotionScale'
import { useMusic } from '@/composables/useMusic'
import { usePreview } from '@/composables/usePreview'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useScrollLock } from '@/composables/useScrollLock'
import { dateParts } from '@/services/dateFormatService'
import { decorOr } from '@/services/decorService'
import { motionTime, starShower } from '@/services/effectsService'
import type { ResolvedSection } from '@/types/event'

/**
 * Portada de sobre vaquero (`sobre-vaquero`). Cerrada: un sobre rosa de papel con orillas
 * de cuero (pespunte, estoperoles, esquinas con conchas y flecos que se mecen), la frase de la
 * portada en la solapa, un moño con estrella de sheriff que la sella, arriba del sobre una
 * placa de cuero grande con el nombre y la edad, y la foto de la festejada redonda en una reata trenzada, medio
 * encimada en una esquina. Debajo, "Toca el sobre". Al tocar empieza la música, el moño se
 * suelta, la solapa se dobla y se abre hacia arriba enseñando el forro de vichy, sale una
 * tarjeta con el nombre y el sobre se va; entran el sombrero (que cae y se mece), el nombre en
 * manuscrita, la edad, la foto en un arco de cuero con estrella (otra foto si la portada trae
 * `imagen_foto_abierta`; si no, la misma), la fecha y los adornos (botas, herraduras, moños y
 * el caballito mecedor). Las solapas se doblan en 2D (scaleY), sin 3D: Safari pintaba mal la
 * vuelta en 3D. Mientras está cerrada la página no hace scroll. Cerrado, unas estrellitas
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
// Adentro puede ir otra foto (imagen_foto_abierta); sin ella, la misma de la portada.
const openPhoto = computed(() => decorOr(props.section.decor ?? {}, 'open_photo', null) ?? photo.value)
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
// Flecos (x de cada tira en el viewBox del sobre) y estoperoles a lo largo de la solapa.
const FRINGE = Array.from({ length: 30 }, (_, i) => 16 + i * 9.8)
const STUDS = [0.18, 0.38, 0.58, 0.78].flatMap((t) => [
  [9 + 151 * t, 116 * t],
  [311 - 151 * t, 116 * t],
])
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
  timers.push(setTimeout(() => (phase.value = 'open'), 1950 * motionScale()))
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
      <!-- La placa de cuero con el nombre y la edad, al inicio y grande. -->
      <p class="hr__plate">
        <span class="hr__plate-name">{{ name }}</span>
        <span v-if="age" class="hr__plate-age">{{ age }}</span>
      </p>
      <div class="hr__env">
        <span class="hr__shadow" aria-hidden="true" />
        <!-- Flecos de cuero colgando de la orilla de abajo. -->
        <svg class="hr__fringe" viewBox="0 0 320 34" aria-hidden="true">
          <path v-for="x in FRINGE" :key="x" :d="`M${x} 0v${22 + (x % 4) * 3}`" />
        </svg>
        <!-- El fondo del sobre, con el forro de vichy que se ve al abrir la solapa. -->
        <svg class="hr__layer" viewBox="0 0 320 200" aria-hidden="true">
          <defs>
            <pattern id="hr-gingham" width="14" height="14" patternUnits="userSpaceOnUse">
              <rect class="hr__g-base" width="14" height="14" />
              <rect class="hr__g-band" width="7" height="14" />
              <rect class="hr__g-band" width="14" height="7" />
            </pattern>
            <linearGradient id="hr-depth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" class="hr__depth-a" />
              <stop offset="1" class="hr__depth-b" />
            </linearGradient>
          </defs>
          <rect class="hr__back" width="320" height="200" rx="8" />
          <path d="M10 6h300L160 112Z" fill="url(#hr-gingham)" />
          <path d="M10 6h300L160 112Z" fill="url(#hr-depth)" />
        </svg>
        <!-- La solapa abierta (su forro): crece hacia arriba cuando la de enfrente ya se dobló. -->
        <div class="hr__flap hr__flap--open" aria-hidden="true">
          <svg viewBox="0 0 320 124">
            <path class="hr__leather" d="M0 0h320L160 124Z" />
            <path d="M18 0h284L160 108Z" fill="url(#hr-gingham)" />
            <path class="hr__stitch" d="M9 0 160 116 311 0" />
          </svg>
        </div>
        <!-- La tarjeta que sale del sobre al abrirlo. -->
        <div class="hr__card" aria-hidden="true">
          <img v-if="hat" :src="hat" alt="" class="hr__card-hat" />
          <span class="hr__card-name">{{ name }}</span>
          <span v-if="age" class="hr__card-age">{{ age }}</span>
        </div>
        <!-- El bolsillo: las tres solapas fijas, con costuras, esquinas de cuero y conchas. -->
        <svg class="hr__layer hr__pocket" viewBox="0 0 320 200" aria-hidden="true">
          <defs>
            <linearGradient id="hr-side" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" class="hr__side-a" />
              <stop offset="1" class="hr__side-b" />
            </linearGradient>
            <linearGradient id="hr-bottom" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" class="hr__bottom-a" />
              <stop offset="1" class="hr__bottom-b" />
            </linearGradient>
          </defs>
          <path d="M0 8Q0 0 8 0L160 112 8 200Q0 200 0 192Z" fill="url(#hr-side)" />
          <path d="M320 8Q320 0 312 0L160 112 312 200Q320 200 320 192Z" fill="url(#hr-side)" />
          <path class="hr__fold" d="M2 3 160 113 318 3" />
          <path class="hr__fold" d="M4 198 160 94 316 198" />
          <path d="M0 192Q0 200 8 200h304q8 0 8-8L160 92Z" fill="url(#hr-bottom)" />
          <path class="hr__stitch hr__stitch--pink" d="M18 191 160 102 302 191" />
          <path class="hr__stitch hr__stitch--pink" d="M7 14v158M313 14v158" />
          <path class="hr__leather" d="M0 150v42q0 8 8 8h42Z" />
          <path class="hr__leather" d="M320 150v42q0 8-8 8h-42Z" />
          <path class="hr__stitch" d="M6 166v26h26M314 166v26h-26" />
          <g class="hr__stud">
            <circle cx="15" cy="185" r="4.4" />
            <circle cx="305" cy="185" r="4.4" />
          </g>
          <path class="hr__shine" d="M24 196 160 100 296 196" />
        </svg>
        <!-- La solapa cerrada: orilla de cuero con pespunte y estoperoles, y la frase. -->
        <div class="hr__flap hr__flap--closed">
          <svg viewBox="0 0 320 132" aria-hidden="true">
            <path class="hr__flap-shadow" d="M0 4h320L160 132Z" />
            <path class="hr__leather" d="M0 0h320L160 124Z" />
            <path class="hr__flap-face" d="M18 0h284L160 108Z" />
            <path class="hr__stitch hr__stitch--pink" d="M32 0 160 98 288 0" />
            <g class="hr__stud">
              <circle v-for="(s, i) in STUDS" :key="i" :cx="s[0]" :cy="s[1]" r="3.2" />
            </g>
          </svg>
          <span class="hr__cover" data-text="title">{{ cover }}</span>
        </div>
        <img v-if="bow" :src="bow" alt="" class="hr__seal" />
        <img v-if="star" :src="star" alt="" class="hr__seal hr__seal-star" />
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
        <figure v-if="photo" class="hr__polaroid hr__polaroid--closed">
          <img :src="photo" alt="" class="hr__photo fx-photo" decoding="async" />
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
      <figure v-if="openPhoto" class="hr__polaroid hr__in" style="--i: 4">
        <img :src="openPhoto" alt="" class="hr__photo fx-photo" decoding="async" />
        <img v-if="star" :src="star" alt="" class="hr__arch-star" />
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
  gap: clamp(4.2rem, 16cqi, 5.6rem);
  width: 100%;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
/*
 * El sobre: capas planas (nada de 3D, que Safari pinta mal bajo un filtro). De atrás hacia
 * adelante: sombra, flecos, fondo con forro de vichy, solapa abierta, tarjeta, bolsillo,
 * placa con el nombre, solapa cerrada, moño con estrella y la foto.
 */
.hr__env {
  --hr-pink: var(--color-primary, #e68aa5);
  --hr-deep: var(--color-primary-strong, #b9647a);
  --hr-leather: var(--color-cuero, var(--color-accent, #b9764f));
  --hr-leather-dark: var(--color-accent-strong, #8a5336);
  --hr-stud: var(--color-oro, #c79a3a);
  --hr-paper: var(--color-paper, #fff8f2);
  position: relative;
  width: min(84cqi, 32rem);
  margin-right: 6cqi;
  aspect-ratio: 8 / 5;
}
.hr--closed .hr__env {
  animation: hr-wiggle calc(4s * var(--motion-scale)) ease-in-out calc(1.6s * var(--motion-scale)) infinite;
}
.hr--opening .hr__env {
  animation: hr-leave calc(0.45s * var(--motion-scale)) calc(1.5s * var(--motion-scale)) ease-in forwards;
}
.hr__shadow {
  position: absolute;
  left: 2%;
  right: 2%;
  bottom: -16%;
  height: 20%;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--hr-deep) 38%, transparent), transparent);
}
.hr__layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.hr__back {
  fill: color-mix(in srgb, var(--hr-pink) 80%, var(--hr-deep));
}
.hr__g-base {
  fill: var(--hr-paper);
}
.hr__g-band {
  fill: color-mix(in srgb, var(--hr-pink) 42%, transparent);
}
.hr__depth-a {
  stop-color: var(--hr-deep);
  stop-opacity: 0;
}
.hr__depth-b {
  stop-color: var(--hr-deep);
  stop-opacity: 0.35;
}
.hr__side-a {
  stop-color: color-mix(in srgb, var(--hr-pink) 62%, #fff);
}
.hr__side-b {
  stop-color: color-mix(in srgb, var(--hr-pink) 92%, var(--hr-deep));
}
.hr__bottom-a {
  stop-color: color-mix(in srgb, var(--hr-pink) 48%, #fff);
}
.hr__bottom-b {
  stop-color: color-mix(in srgb, var(--hr-pink) 78%, #fff);
}
.hr__pocket {
  z-index: 4;
}
.hr__fold {
  fill: none;
  stroke: color-mix(in srgb, var(--hr-deep) 40%, transparent);
  stroke-width: 6;
}
.hr__shine {
  fill: none;
  stroke: rgb(255 255 255 / 0.5);
  stroke-width: 1.2;
}
.hr__leather {
  fill: var(--hr-leather);
  stroke: var(--hr-leather-dark);
  stroke-width: 1.2;
}
.hr__stitch {
  fill: none;
  stroke: color-mix(in srgb, var(--hr-paper) 85%, transparent);
  stroke-width: 1.6;
  stroke-dasharray: 5 4;
  stroke-linecap: round;
}
.hr__stitch--pink {
  stroke: rgb(255 255 255 / 0.85);
}
.hr__stud circle {
  fill: var(--hr-stud);
  stroke: color-mix(in srgb, var(--hr-stud) 55%, #000);
  stroke-width: 0.8;
}
/* Flecos de cuero bajo la orilla: se mecen con el sobre. */
.hr__fringe {
  position: absolute;
  left: 0;
  top: 95%;
  width: 100%;
  height: 17%;
  overflow: visible;
  transform-origin: 50% 0;
  animation: hr-fringe calc(2.6s * var(--motion-scale)) ease-in-out infinite;
}
.hr__fringe path {
  fill: none;
  stroke: var(--hr-leather);
  stroke-width: 5;
  stroke-linecap: round;
}
/* Las solapas: la cerrada se dobla (scaleY 1 → 0) y luego crece la abierta (0 → -1). */
.hr__flap {
  position: absolute;
  inset: 0 0 auto;
  height: 62%;
  transform-origin: 50% 0;
}
.hr__flap svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.hr__flap--closed {
  height: 66%;
  z-index: 6;
}
.hr__flap--open {
  z-index: 2;
  transform: scaleY(0);
}
.hr--opening .hr__flap--closed {
  animation: hr-fold calc(0.32s * var(--motion-scale)) calc(0.15s * var(--motion-scale)) ease-in forwards;
}
.hr--opening .hr__flap--open {
  animation: hr-unfold calc(0.4s * var(--motion-scale)) calc(0.47s * var(--motion-scale)) ease-out forwards;
}
.hr__flap-shadow {
  fill: color-mix(in srgb, var(--hr-deep) 30%, transparent);
}
.hr__flap-face {
  fill: color-mix(in srgb, var(--hr-pink) 55%, #fff);
}
.hr__cover {
  position: absolute;
  left: 50%;
  top: 11%;
  width: 52%;
  translate: -50% 0;
  text-align: center;
  font-family: var(--t-title-font, var(--font-caps));
  font-size: calc(clamp(0.74rem, 3.8cqi, 1.1rem) * var(--t-title-size, 1));
  letter-spacing: 0.06em;
  line-height: 1.25;
  text-transform: uppercase;
  color: var(--t-title-color, var(--hr-deep));
}
/* La tarjeta de adentro: sube cuando la solapa ya se abrió. */
.hr__card {
  position: absolute;
  left: 8%;
  right: 8%;
  top: 5%;
  height: 88%;
  z-index: 3;
  display: grid;
  align-content: start;
  justify-items: center;
  padding-top: 4%;
  border-radius: 0.4rem;
  background: var(--hr-paper);
  outline: 1.5px dashed color-mix(in srgb, var(--hr-pink) 80%, transparent);
  outline-offset: -0.4rem;
  box-shadow: 0 -0.2rem 0.6rem rgb(122 74 54 / 0.12);
}
.hr--opening .hr__card {
  animation: hr-card-rise calc(0.7s * var(--motion-scale)) calc(0.8s * var(--motion-scale))
    cubic-bezier(0.25, 1.1, 0.4, 1) forwards;
}
.hr__card-hat {
  width: 26%;
}
.hr__card-name {
  font-family: var(--t-name-font, var(--font-script));
  font-size: clamp(1.8rem, 10cqi, 3rem);
  line-height: 1;
  color: var(--hr-deep);
}
.hr__card-age {
  font-family: var(--font-caps);
  font-size: clamp(0.7rem, 3.4cqi, 1rem);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-accent, var(--hr-leather));
}
/* «Madison · cumple 3» en una placa de cuero con pespunte, arriba del sobre: se mece apenas. */
.hr__plate {
  position: relative;
  z-index: 5;
  display: grid;
  justify-items: center;
  margin: 0 0 calc(-0.4 * clamp(4.2rem, 16cqi, 5.6rem));
  padding: 0.5rem clamp(1.6rem, 8cqi, 2.6rem) 0.75rem;
  border-radius: 0.8rem;
  background: linear-gradient(170deg, color-mix(in srgb, var(--color-cuero, var(--color-accent)) 82%, #fff), var(--color-cuero, var(--color-accent)));
  outline: 2px dashed color-mix(in srgb, var(--color-paper, #fff8f2) 85%, transparent);
  outline-offset: -0.38rem;
  box-shadow: 0 0.45rem 0.9rem rgb(122 74 54 / 0.3);
  rotate: -3deg;
  transform-origin: 50% 0;
  animation: hr-sway calc(5s * var(--motion-scale)) ease-in-out infinite;
}
.hr--opening .hr__plate {
  animation: hr-fade calc(0.3s * var(--motion-scale)) ease-in forwards;
}
.hr__plate-name {
  font-family: var(--t-name-font, var(--font-script));
  font-size: clamp(3rem, 16cqi, 4.6rem);
  line-height: 1.05;
  color: var(--color-paper, #fff8f2);
}
.hr__plate-age {
  font-family: var(--font-caps);
  font-size: clamp(0.95rem, 4.6cqi, 1.4rem);
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--color-paper, #fff8f2);
}
/* El moño que sella la solapa, con una estrella de sheriff al centro: se suelta al abrir. */
.hr__seal {
  position: absolute;
  left: 50%;
  top: 62%;
  width: 21%;
  translate: -50% -50%;
  z-index: 7;
}
.hr__seal-star {
  width: 8%;
  top: 60%;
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
  right: -15%;
  bottom: -32%;
  width: 54%;
  rotate: 5deg;
  z-index: 8;
}
.hr--opening .hr__polaroid--closed {
  animation: hr-pol-off calc(0.5s * var(--motion-scale)) calc(0.1s * var(--motion-scale)) ease-in forwards;
}
.hr--opening .hr__tap {
  animation: hr-fade calc(0.3s * var(--motion-scale)) ease-in forwards;
}
.hr__photo {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}
/* Afuera la foto va redonda, dentro de una reata trenzada (el lazo enrollado). */
.hr__polaroid--closed {
  padding: 0.5rem;
  border-radius: 50%;
  background: repeating-conic-gradient(
    var(--color-accent-soft, #e2b48c) 0 5deg,
    var(--hr-leather) 5deg 10deg
  );
  box-shadow:
    inset 0 0 0 1px var(--hr-leather-dark),
    0 0.5rem 1.1rem rgb(122 74 54 / 0.32);
}
.hr__polaroid--closed .hr__photo {
  border-radius: 50%;
  box-shadow: 0 0 0 0.18rem var(--hr-paper);
}
/* Adentro, en arco de cuero con pespunte y una estrella de sheriff arriba. */
.hr__open .hr__polaroid {
  padding: 0.6rem;
  border-radius: 999px 999px 0.9rem 0.9rem;
  background: linear-gradient(170deg, color-mix(in srgb, var(--color-cuero, var(--color-accent)) 80%, #fff), var(--color-cuero, var(--color-accent)));
  outline: 1.5px dashed color-mix(in srgb, var(--color-paper, #fff8f2) 85%, transparent);
  outline-offset: -0.32rem;
}
.hr__open .hr__photo {
  aspect-ratio: 4 / 5;
  border-radius: 999px 999px 0.5rem 0.5rem;
}
.hr__arch-star {
  position: absolute;
  left: 50%;
  top: -1.3rem;
  width: 2.8rem;
  translate: -50% 0;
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

@keyframes hr-fold {
  to {
    transform: scaleY(0);
  }
}
@keyframes hr-unfold {
  from {
    transform: scaleY(0);
  }
  to {
    transform: scaleY(-1);
  }
}
@keyframes hr-card-rise {
  to {
    transform: translateY(-48%);
  }
}
@keyframes hr-leave {
  to {
    transform: translateY(-6%) scale(1.06);
    opacity: 0;
  }
}
@keyframes hr-fade {
  to {
    opacity: 0;
  }
}
@keyframes hr-pol-off {
  to {
    transform: translate(40%, 20%) rotate(14deg);
    opacity: 0;
  }
}
@keyframes hr-fringe {
  0%,
  100% {
    transform: skewX(-5deg);
  }
  50% {
    transform: skewX(5deg);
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
  .hr__fringe,
  .hr__plate,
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
