<script setup lang="ts">
import { computed, ref } from 'vue'
import FxText from '@/components/ui/FxText.vue'
import LiveItineraryBanner from '@/components/ui/LiveItineraryBanner.vue'
import { useEvent } from '@/composables/useEvent'
import { useLiveItinerary } from '@/composables/useLiveItinerary'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useTimelineProgress } from '@/composables/useTimelineProgress'
import { vReveal } from '@/directives/reveal'
import { time12h } from '@/services/dateFormatService'
import { decorOr } from '@/services/decorService'
import { ENGRAVED_ICONS, momentDrawing } from '@/services/engravedIconService'
import starUrl from '@/themes/_shared/assets/estrella.svg?url'
import type { ResolvedSection } from '@/types/event'

/**
 * Itinerario en constelación ("constelacion"): va directo sobre la página. Un hilo de puntos
 * dorados baja por el centro y de él se encienden las estrellas, una por momento; a un lado y a
 * otro, alternando, el dibujo de línea del momento (momentDrawing), su hora en serif y la
 * actividad en caligrafía; remata una tiara chica (ranura `corona`, `imagen_corona`; sin ella,
 * `tiara-oro.webp`; con `ninguna`, una estrella). Con
 * "línea que se llena" los puntos se iluminan al bajar (el relleno crece con scaleY bajo una
 * máscara quieta, así los puntos no se deforman) y cada estrella se enciende (opacity y scale)
 * cuando llega el hilo; el remate, al final. Sin ese efecto o con menos movimiento todo está
 * encendido. Las estrellas toman las ranuras `estrella` y `estrella_cinco` (alternadas y
 * giradas). Sin lunas: el momento que `momentDrawing` dibujaría con una lleva la bola disco.
 * Con "en vivo", el día del evento marca el momento actual y atenúa lo pasado. Efectos:
 * `estrellas_estallan` (cada estrella suelta chispas al encenderse), `corona_desciende` (la tiara
 * del final baja y se asienta) y `destello`. Nada se anima dentro de un SVG. Sirve en cualquier
 * tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const reduced = useReducedMotion()

const items = computed(() => event.value.itinerary)
const title = computed(() => props.section.title ?? 'Itinerario')
const { live } = useLiveItinerary(
  () => items.value,
  () => event.value.starts_at,
  () => event.value.timezone,
  () => !!props.section.live,
)

const track = ref<HTMLElement | null>(null)
const stops = ref<HTMLElement[]>([])
const { fill, active } = useTimelineProgress(
  track,
  stops,
  () => props.section.effects.includes('timeline-fill') && !reduced.value,
)

// Cada nodo gira distinto.
const TURNS = [-12, 10, -4, 18, -18, 6]
const star = computed(() => decorOr(props.section.decor, 'star', null))
const starFive = computed(() => decorOr(props.section.decor, 'star_five', star.value))
const crown = computed(() =>
  decorOr(props.section.decor, 'crown', resolveAsset.value('tiara-oro.webp')),
)
const has = (effect: string) => props.section.effects.includes(effect)
const glint = (src: string) => ({ '--fx-glint-mask': `url(${JSON.stringify(src)})` })
const endStar = computed(() => starFive.value ?? starUrl)

const rows = computed(() =>
  items.value.map((item, i) => {
    const key = momentDrawing(item.icon, item.label)
    const photo = i % 2 === 0 ? starFive.value : star.value
    return {
      ...item,
      drawing: ENGRAVED_ICONS[key === 'luna' ? 'bola_disco' : key],
      star: photo ?? starUrl,
      turn: photo ? `${TURNS[i % TURNS.length]}deg` : undefined,
    }
  }),
)
const ended = computed(() => active.value >= items.value.length)
</script>

<template>
  <div class="ic">
    <h2 class="ic__title" data-text="title"><FxText :text="title" :effects="section.effects" /></h2>
    <span class="ic__rule" aria-hidden="true"><img :src="star ?? starUrl" alt="" draggable="false" loading="lazy" /></span>
    <LiveItineraryBanner :state="live" :moments="items" />

    <div class="ic__sky" :class="{ 'ic__sky--photo': star || starFive }">
      <div ref="track" class="ic__track">
        <span class="ic__thread" aria-hidden="true">
          <span class="ic__thread-fill" :style="{ transform: `scaleY(${fill})` }" />
        </span>
        <ol class="ic__list">
          <li
            v-for="(item, i) in rows"
            :key="`${item.time}-${item.label}`"
            class="ic__stop"
            :class="[
              i % 2 === 0 ? 'is-left' : 'is-right',
              {
                'is-on': i < active,
                'is-past': live?.past[i],
                'is-now': live?.current === i,
              },
            ]"
          >
            <span ref="stops" class="ic__node" data-fx-pop aria-hidden="true">
              <img
                :src="item.star"
                alt=""
                class="ic__star"
                :style="{ rotate: item.turn }"
                draggable="false"
                loading="lazy"
              />
            </span>
            <div class="ic__moment">
              <!-- eslint-disable-next-line vue/no-v-html -- dibujos fijos del código, sin datos del evento -->
              <svg class="ic__drawing" viewBox="0 0 48 48" aria-hidden="true" v-html="item.drawing" />
              <time class="ic__time" data-text="time" :datetime="item.time">{{ time12h(item.time) }}</time>
              <span class="ic__label" data-text="activity">{{ item.label }}</span>
            </div>
          </li>
        </ol>
      </div>
      <span class="ic__end" :class="{ 'is-on': ended, 'ic__end--crown': crown }" aria-hidden="true">
        <!-- Lo que se mueve son los envoltorios; la sombra va en la imagen, que está quieta. -->
        <span class="ic__end-art">
          <span v-reveal="!!crown && has('crown-drop')" class="ic__end-drop" data-fx-crown>
            <img :src="crown ?? endStar" alt="" draggable="false" loading="lazy" decoding="async" />
            <span v-if="crown && has('metal-glint')" class="fx-glint" :style="glint(crown)" />
          </span>
        </span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.ic {
  --ic-gold: var(--color-oro-claro, var(--color-oro, var(--color-accent)));
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 0.8rem;
  max-width: 28rem;
  margin: 0 auto;
  padding-block: 0.4rem 0.9rem;
  text-align: center;
  color: var(--color-text);
}
.ic__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.6rem, 14cqi, 3.6rem) * var(--t-title-size, 1));
  line-height: 1.15;
  color: var(--t-title-color, var(--color-primary));
}
.ic__rule {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: 9rem;
}
.ic__rule::before,
.ic__rule::after {
  content: '';
  flex: 1;
  height: 1px;
  background: linear-gradient(to right, transparent, var(--ic-gold));
}
.ic__rule::after {
  transform: scaleX(-1);
}
.ic__rule img {
  width: 0.8rem;
  height: 0.8rem;
}
.ic__sky {
  display: grid;
  justify-items: center;
  width: 100%;
  /* polvo de estrellas quieto detrás del hilo */
  background:
    radial-gradient(circle at 6% 2%, var(--ic-gold) 0 1.2px, transparent 2px),
    radial-gradient(circle at 87% 3%, var(--ic-gold) 0 1.6px, transparent 2.4px),
    radial-gradient(circle at 97% 41%, var(--ic-gold) 0 1px, transparent 1.8px),
    radial-gradient(circle at 3% 53%, var(--ic-gold) 0 1.6px, transparent 2.4px),
    radial-gradient(circle at 96% 73%, var(--ic-gold) 0 1.2px, transparent 2px),
    radial-gradient(circle at 9% 91%, var(--ic-gold) 0 1px, transparent 1.8px),
    radial-gradient(circle at 74% 97%, var(--ic-gold) 0 1.4px, transparent 2.2px);
}
.ic__track {
  position: relative;
  width: 100%;
  padding-block: 0.8rem 1.4rem;
}
/*
 * El hilo: la máscara (quieta) hace los puntos; por dentro, el hilo apagado y el relleno, que
 * crece con scaleY. Así los puntos nunca se estiran.
 */
.ic__thread {
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(50% - 3px);
  width: 6px;
  -webkit-mask: radial-gradient(circle, #000 0 1.6px, transparent 2.7px) center top / 6px 10px repeat-y;
  mask: radial-gradient(circle, #000 0 1.6px, transparent 2.7px) center top / 6px 10px repeat-y;
}
.ic__thread::before,
.ic__thread-fill {
  content: '';
  position: absolute;
  inset: 0;
}
.ic__thread::before {
  background: var(--ic-gold);
  opacity: 0.28;
}
.ic__thread-fill {
  background: var(--ic-gold);
  transform-origin: top;
  transition: transform calc(0.15s * var(--motion-scale)) linear;
}
.ic__list {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ic__stop {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 2.6rem minmax(0, 1fr);
  align-items: start;
  transition: opacity calc(0.4s * var(--motion-scale)) ease;
}
/* los momentos de un lado y del otro se entrelazan */
.ic__stop + .ic__stop {
  margin-top: -2.2rem;
}
.ic__node {
  grid-column: 2;
  grid-row: 1;
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 2.6rem;
  height: 2.6rem;
  margin-top: 2.7rem;
}
/* el resplandor y el fondo que corta el hilo detrás de la estrella */
.ic__node::before {
  content: '';
  position: absolute;
  inset: -0.5rem;
  border-radius: 50%;
  background: radial-gradient(
    closest-side,
    color-mix(in srgb, var(--ic-gold) 55%, transparent),
    transparent
  );
  opacity: 0;
  transform: scale(0.4);
  transition:
    opacity calc(0.6s * var(--motion-scale)) ease,
    transform calc(0.6s * var(--motion-scale)) var(--ease-out, ease-out);
}
.ic__star {
  position: relative;
  display: block;
  width: 1.7rem;
  height: 1.7rem;
  opacity: 0.4;
  transform: scale(0.55);
  transition:
    opacity calc(0.45s * var(--motion-scale)) ease,
    transform calc(0.7s * var(--motion-scale)) cubic-bezier(0.3, 1.6, 0.5, 1);
}
.is-on .ic__node::before {
  opacity: 1;
  transform: none;
}
.is-on .ic__star {
  opacity: 1;
  transform: none;
}
.ic__moment {
  grid-row: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 0.15rem;
  min-width: 0;
  padding-bottom: 0.6rem;
  opacity: 0.4;
  transition:
    opacity calc(0.55s * var(--motion-scale)) ease,
    transform calc(0.7s * var(--motion-scale)) var(--ease-out, ease-out);
}
.is-left .ic__moment {
  grid-column: 1;
  transform: translateX(-0.7rem);
}
.is-right .ic__moment {
  grid-column: 3;
  transform: translateX(0.7rem);
}
.is-on .ic__moment {
  opacity: 1;
  transform: none;
}
.ic__drawing {
  width: calc(3.1rem * var(--t-activity-size, 1));
  height: auto;
  margin-bottom: 0.2rem;
  overflow: visible;
  fill: none;
  stroke: var(--ic-gold);
  stroke-width: 1.15;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.ic__time {
  font-family: var(--t-time-font, var(--font-serif));
  font-weight: 600;
  font-size: calc(1.05rem * var(--t-time-size, 1));
  letter-spacing: 0.14em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--t-time-color, var(--ic-gold));
}
.ic__label {
  max-width: 100%;
  font-family: var(--t-activity-font, var(--font-script));
  font-size: calc(clamp(1.65rem, 8cqi, 2.15rem) * var(--t-activity-size, 1));
  line-height: 1.12;
  text-wrap: balance;
  overflow-wrap: anywhere;
  color: var(--t-activity-color, var(--color-text));
}
.ic__sky--photo .ic__star {
  width: 2.1rem;
  height: 2.1rem;
  object-fit: contain;
}
.ic__end {
  display: block;
  width: 2.6rem;
}
.ic__end--crown {
  width: min(46cqi, 9.5rem);
  margin-top: 0.4rem;
}
.ic__end-drop {
  position: relative;
  display: block;
}
.ic__end-art {
  display: block;
  opacity: 0.3;
  transform: rotate(calc(-14deg * var(--tilt-scale, 1))) scale(0.75);
  transition:
    opacity calc(0.8s * var(--motion-scale)) ease,
    transform calc(1s * var(--motion-scale)) cubic-bezier(0.3, 1.4, 0.5, 1);
}
.ic__end img {
  display: block;
  width: 100%;
  height: auto;
}
.ic__end--crown img {
  filter: drop-shadow(0 8px 8px rgb(10 0 2 / 0.5));
}
/* La tiara va derecha: sin el giro de la estrella. */
.ic__end--crown .ic__end-art {
  transform: scale(0.85);
}
.ic__end--crown.is-on .ic__end-art {
  transform: none;
}
.ic__end.is-on .ic__end-art {
  opacity: 1;
  transform: none;
}

/* En vivo: lo pasado se atenúa y la estrella del momento actual late despacio. */
.ic__stop.is-past {
  opacity: 0.45;
}
.ic__stop.is-now .ic__label {
  color: var(--ic-gold);
}
.ic__stop.is-now .ic__node::before {
  animation: ic-now calc(2.4s * var(--motion-scale)) ease-in-out infinite;
}
@keyframes ic-now {
  0%,
  100% {
    opacity: 0.3;
    transform: scale(0.8);
  }
  50% {
    opacity: 1;
    transform: scale(1.35);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ic__thread-fill,
  .ic__stop,
  .ic__node::before,
  .ic__star,
  .ic__moment,
  .ic__end-art {
    transition: none;
  }
  .ic__stop.is-now .ic__node::before {
    animation: none;
  }
}
</style>
