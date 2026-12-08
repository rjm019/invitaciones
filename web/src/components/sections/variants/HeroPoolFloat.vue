<script setup lang="ts">
import { computed, ref } from 'vue'
import PoolBand from '@/components/ui/PoolBand.vue'
import { useEvent } from '@/composables/useEvent'
import { useMusic } from '@/composables/useMusic'
import { usePointerLayers } from '@/composables/usePointerLayers'
import { usePreview } from '@/composables/usePreview'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useScrollLock } from '@/composables/useScrollLock'
import { dateParts, hourMinute, time12h } from '@/services/dateFormatService'
import type { ResolvedSection } from '@/types/event'

/**
 * Portada de pool party (`flotador`). Cerrada: una tarjeta de fiesta con palmeras rosas a los
 * lados, destellos, el título en manuscrita, el nombre, la edad, la fecha y abajo la alberca
 * con la escalerilla, la pelota y el flamenco; se toca para entrar. Al tocar empieza la música
 * y la foto de la festejada sale flotando del agua, en un arco con una dona y lentes de
 * corazón. Con "menos movimiento" (o en la vista previa) ya aparece abierta y quieta. Solo
 * transform y opacity. Sirve en cualquier tema.
 *
 * Con `beach` (la que abre `sobre-alberca`) lleva detalles de playa y la página sigue al dedo o
 * al cursor (`usePointerLayers`): la foto y los adornos se mueven a distinta profundidad. La foto
 * es siempre una sola: la de la portada.
 */
// `opened`: llega abierta (la pone `sobre-alberca`); `beach`: más detalles de playa.
const props = defineProps<{ section: ResolvedSection; opened?: boolean; beach?: boolean }>()
const { event, resolveAsset } = useEvent()
const music = useMusic()
const reduced = useReducedMotion()
const preview = usePreview()

const open = ref(props.opened || (preview.value ? !!preview.value.envelopeOpen : reduced.value))
useScrollLock(() => !open.value)

const name = computed(
  () => event.value.celebrant.short_name || event.value.celebrant.full_name || event.value.title,
)
const title = computed(() => props.section.title ?? '¡Vamos a la alberca!')
const age = computed(() => props.section.subtitle || event.value.subtitle || '')
const button = computed(() => props.section.button ?? 'Toca para entrar')
const photo = computed(() => resolveAsset.value(props.section.image ?? null))
const root = ref<HTMLElement | null>(null)
usePointerLayers(root)
const when = computed(() => {
  const iso = event.value.starts_at
  if (!iso) return ''
  const p = dateParts(iso, event.value.timezone)
  return `${p.day} de ${p.month} · ${time12h(hourMinute(iso, event.value.timezone))}`
})
const art = (file: string) => resolveAsset.value(file)

function enter() {
  if (open.value) return
  void music?.play() // dentro del toque: así iOS sí deja sonar
  open.value = true
}
</script>

<template>
  <div
    ref="root"
    class="hp"
    :class="{ 'is-open': open }"
    :role="open ? undefined : 'button'"
    :tabindex="open ? undefined : 0"
    :aria-label="open ? undefined : button"
    @click="enter"
    @keydown.enter.prevent="enter"
    @keydown.space.prevent="enter"
  >
    <div class="hp__sky" :class="{ 'hp__sky--beach': beach }">
      <template v-for="side in ['left', 'right']" :key="side">
        <img :src="art('palmera-clara.svg') ?? ''" alt="" class="hp__palm hp__palm--far" :class="`is-${side}`" />
        <img :src="art('palmera.svg') ?? ''" alt="" class="hp__palm hp__palm--near" :class="`is-${side}`" />
      </template>

      <template v-if="beach">
        <img :src="art('sol-playa.svg') ?? ''" alt="" class="hp__deco hp__deco--sun" />
        <img :src="art('sombrilla.svg') ?? ''" alt="" class="hp__deco hp__deco--umbrella" />
        <img :src="art('tabla-surf.svg') ?? ''" alt="" class="hp__deco hp__deco--board" />
        <img :src="art('coco-bebida.svg') ?? ''" alt="" class="hp__deco hp__deco--drink" />
        <img :src="art('estrella-mar.svg') ?? ''" alt="" class="hp__deco hp__deco--star" />
        <img :src="art('concha.svg') ?? ''" alt="" class="hp__deco hp__deco--shell" />
        <span class="hp__road" aria-hidden="true">
          <img :src="art('convertible.svg') ?? ''" alt="" class="hp__car" />
        </span>
      </template>

      <h1 class="hp__title" data-text="title">{{ title }}</h1>
      <p v-if="section.text" class="hp__text" data-text="text">{{ section.text }}</p>

      <figure v-if="open && photo" class="hp__photo">
        <img :src="photo" :alt="name" class="hp__img fx-photo" decoding="async" />
        <img :src="art('lentes-corazon.svg') ?? ''" alt="" class="hp__glasses" />
        <img :src="art('dona-inflable.svg') ?? ''" alt="" class="hp__donut" />
      </figure>

      <p class="hp__name">{{ name }}</p>
      <p v-if="age" class="hp__age" data-text="subtitle">{{ age }}</p>
      <p v-if="when" class="hp__date">{{ when }}</p>
    </div>

    <PoolBand class="hp__pool">
      <p v-if="!open" class="hp__tap" data-text="button">{{ button }}</p>
      <p v-else class="hp__tap hp__tap--place">{{ event.venue.display_name || event.venue.name }}</p>
    </PoolBand>
  </div>
</template>

<style scoped>
.hp {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100svh;
  overflow: hidden;
  text-align: center;
  background: var(--color-paper);
}
.hp:not(.is-open) {
  cursor: pointer;
}
.hp__sky {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  padding: 2.5rem 15% 1.5rem;
}
/* El convertible pasa por debajo de la fecha. */
.hp__sky--beach {
  padding-bottom: 4.6rem;
}
.hp__palm {
  position: absolute;
  bottom: -0.4rem;
  height: auto;
  transform-origin: 43% 100%;
  animation: hp-sway calc(5.5s * var(--motion-scale)) ease-in-out infinite alternate;
  pointer-events: none;
}
.hp__palm--far {
  width: min(42%, 12rem);
  bottom: 24%;
  opacity: 0.8;
}
.hp__palm--near {
  width: min(32%, 9.5rem);
  animation-delay: -2.7s;
}
.hp__palm.is-left {
  left: -12%;
}
.hp__palm.is-right {
  right: -12%;
  scale: -1 1;
}
.hp__title {
  position: relative;
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.5rem, 13vw, 4rem) * var(--t-title-size, 1));
  line-height: 1.15;
  color: var(--t-title-color, var(--color-primary-strong));
}
.hp__text {
  position: relative;
  margin: 0.4rem 0 0;
  font-weight: 600;
  letter-spacing: 0.08em;
  font-size: calc(0.95rem * var(--t-text-size, 1));
  color: var(--t-text-color, var(--color-text));
}
.hp__name {
  position: relative;
  margin: 0.4rem 0 0;
  font-family: var(--font-script);
  font-size: clamp(2.8rem, 15vw, 4.6rem);
  line-height: 1.2;
  color: var(--color-primary);
}
.hp__age {
  position: relative;
  margin: 0;
  font-weight: 700;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  font-size: calc(1rem * var(--t-subtitle-size, 1));
  color: var(--t-subtitle-color, var(--color-text));
}
.hp__date {
  position: relative;
  margin: 0.6rem 0 0;
  font-family: var(--font-script);
  font-size: clamp(1.2rem, 5.4vw, 1.7rem);
  white-space: nowrap;
  color: var(--color-primary-strong);
}
.hp__photo {
  position: relative;
  width: min(100%, 17rem);
  margin: 0.8rem 0 0;
  animation: hp-rise calc(1.1s * var(--motion-scale)) cubic-bezier(0.25, 1.2, 0.4, 1) both;
}
.hp__img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  object-position: 50% 40%;
  border-radius: 999px 999px 1.4rem 1.4rem;
  border: 0.4rem solid #fff;
  box-shadow:
    0 0 0 0.22rem var(--color-primary),
    var(--shadow-card);
}
.hp__glasses {
  position: absolute;
  left: -12%;
  top: 8%;
  width: 36%;
  rotate: -16deg;
}
.hp__donut {
  position: absolute;
  right: -11%;
  bottom: -5%;
  width: 34%;
  animation: hp-spin calc(18s * var(--motion-scale)) linear infinite;
}
.hp .hp__pool {
  flex: none;
  min-height: 9.5rem;
}
.hp__tap {
  margin: 0;
  padding: 2.2rem 24% 2.4rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-size: calc(0.9rem * var(--t-button-size, 1));
  color: var(--t-button-color, #fff);
  text-shadow: 0 1px 3px rgb(0 70 90 / 0.45);
}
.hp:not(.is-open) .hp__tap {
  animation: hp-pulse calc(1.6s * var(--motion-scale)) ease-in-out infinite alternate;
}
.hp__tap--place {
  text-transform: none;
  letter-spacing: 0.04em;
}
/* La foto sigue al dedo (transform: translate es de la entrada, hp-rise). */
.hp__sky--beach .hp__photo {
  transform: translate(calc(var(--px, 0) * 0.8rem), calc(var(--py, 0) * 0.5rem))
    rotate(calc(var(--px, 0) * 1.5deg));
}
/* Más aire entre bloques cuando llega desde el sobre. */
.hp__sky--beach {
  gap: 0.7rem;
  padding-top: 3.4rem;
}
.hp__sky--beach .hp__name {
  margin-top: 1rem;
}
.hp__sky--beach .hp__date {
  margin-top: 1rem;
}
/* Detalles de playa: a las orillas, sin tapar el texto ni la cara. */
.hp__deco {
  position: absolute;
  height: auto;
  pointer-events: none;
  transform: translate(calc(var(--px, 0) * -0.6rem), calc(var(--py, 0) * -0.4rem));
  animation: hp-float calc(4.2s * var(--motion-scale)) ease-in-out infinite alternate;
}
.hp__deco--sun {
  right: -1.4rem;
  top: -1.2rem;
  width: min(30%, 8.5rem);
  animation: hp-spin calc(40s * var(--motion-scale)) linear infinite;
}
.hp__deco--umbrella {
  left: -1.6rem;
  top: 0.4rem;
  width: min(27%, 8rem);
}
.hp__deco--board {
  left: 1%;
  top: 40%;
  width: min(12%, 3.6rem);
  animation-delay: -1.2s;
}
.hp__deco--drink {
  right: 2%;
  top: 38%;
  width: min(15%, 4.4rem);
  animation-delay: -2.4s;
}
.hp__deco--star {
  left: 4%;
  top: 66%;
  width: min(14%, 4rem);
  animation-delay: -3s;
}
.hp__deco--shell {
  right: 4%;
  top: 63%;
  width: min(13%, 3.8rem);
  animation-delay: -0.6s;
}
.hp__road {
  position: absolute;
  inset: auto 0 0.2rem;
  z-index: 2;
  height: 0;
  pointer-events: none;
}
.hp__road {
  animation: hp-drive calc(11s * var(--motion-scale)) linear infinite;
}
.hp__car {
  position: absolute;
  left: 0;
  bottom: -0.6rem;
  width: min(30%, 8rem);
}
@keyframes hp-drive {
  from {
    translate: -34% 0;
  }
  to {
    translate: 104% 0;
  }
}
@keyframes hp-float {
  from {
    translate: 0 0;
    rotate: -6deg;
  }
  to {
    translate: 0 -0.45rem;
    rotate: 5deg;
  }
}
@keyframes hp-sway {
  from {
    rotate: -2.5deg;
  }
  to {
    rotate: 2.5deg;
  }
}
@keyframes hp-rise {
  from {
    opacity: 0;
    translate: 0 45vh;
  }
  to {
    opacity: 1;
    translate: 0 0;
  }
}
@keyframes hp-spin {
  to {
    rotate: 360deg;
  }
}
@keyframes hp-pulse {
  to {
    scale: 1.07;
  }
}
@media (prefers-reduced-motion: reduce) {
  .hp__palm,
  .hp__photo,
  .hp__donut,
  .hp__deco,
  .hp__tap {
    animation: none !important;
  }
  .hp__road {
    animation: none !important;
    translate: 62% 0;
  }
}
</style>
