<script setup lang="ts">
import { computed, ref } from 'vue'
import LiveItineraryBanner from '@/components/ui/LiveItineraryBanner.vue'
import { useEvent } from '@/composables/useEvent'
import { useLiveItinerary } from '@/composables/useLiveItinerary'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useTimelineProgress } from '@/composables/useTimelineProgress'
import { time12h } from '@/services/dateFormatService'
import type { ResolvedSection } from '@/types/event'

/**
 * Itinerario de reata (`reata`): una cuerda trenzada baja por el centro de la sección y de
 * ella cuelga una herradura por cada momento, con la hora dentro (en un círculo rosa) y la
 * actividad a un lado; las herraduras alternan de lado, ligeramente giradas, como ensartadas
 * en el lazo. Al llegar a la pantalla cada herradura cae a su lugar con un rebote corto,
 * escalonadas. Con "en vivo", el día del evento el momento actual se resalta y lo pasado se
 * atenúa, igual que en los otros itinerarios. Cada herradura lleva un moño y, ya en su
 * lugar, se mece colgada de la reata; arriba, la reata cuelga de una estrella de sheriff.
 * Con "línea que se llena" (timeline-fill) reacciona al scroll como los otros itinerarios: la
 * reata se pinta de rosa conforme bajas y cada herradura, tenue y arriba hasta entonces, cae
 * a su lugar con su rebote cuando la cuerda llega a ella.
 * Con "menos movimiento" no caen ni se mecen. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const reduced = useReducedMotion()

const items = computed(() => event.value.itinerary)
const title = computed(() => props.section.title ?? 'Itinerario')
const shoe = computed(() => resolveAsset.value('herradura-rosa.svg'))
const bow = computed(() => resolveAsset.value('lazo-rosa.svg'))
const star = computed(() => resolveAsset.value('estrella-sheriff.svg'))

const { live } = useLiveItinerary(
  () => items.value,
  () => event.value.starts_at,
  () => event.value.timezone,
  () => !!props.section.live,
)
const rows = computed(() => items.value.map((item) => ({ ...item, clock: time12h(item.time) })))

// Cada herradura es el "punto" que se enciende cuando la reata llega a ella al hacer scroll.
const fillOn = computed(() => props.section.effects.includes('timeline-fill') && !reduced.value)
const track = ref<HTMLElement | null>(null)
const stops = ref<HTMLElement[]>([])
const { fill, active } = useTimelineProgress(track, stops, () => fillOn.value)
</script>

<template>
  <div class="ir" :class="{ 'ir--drop': fillOn }">
    <h2 class="ir__title" data-text="title">{{ title }}</h2>
    <LiveItineraryBanner :state="live" :moments="items" />

    <ol ref="track" class="ir__list">
      <span
        v-if="fillOn"
        class="ir__rope-fill"
        :style="{ transform: `scaleY(${fill})` }"
        aria-hidden="true"
      />
      <img v-if="star" :src="star" alt="" class="ir__cap" aria-hidden="true" />
      <li
        v-for="(item, i) in rows"
        :key="`${item.time}-${item.label}`"
        class="ir__stop"
        :class="[
          i % 2 === 0 ? 'is-left' : 'is-right',
          { 'is-lit': i < active, 'is-past': live?.past[i], 'is-now': live?.current === i },
        ]"
        :style="{ '--i': i }"
        data-cascade
      >
        <div ref="stops" class="ir__shoe">
          <div class="ir__swing" :style="{ animationDelay: `calc(${-i * 0.9}s * var(--motion-scale))` }">
            <img v-if="shoe" :src="shoe" alt="" class="ir__img" loading="lazy" />
            <img v-if="bow" :src="bow" alt="" class="ir__bow" loading="lazy" />
            <span class="ir__time" data-text="time">{{ item.clock }}</span>
          </div>
        </div>
        <p class="ir__label" data-text="activity">{{ item.label }}</p>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.ir {
  container-type: inline-size;
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  text-align: center;
  --shoe: clamp(5.4rem, 30cqi, 7.4rem);
}
.ir__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.2rem, 11cqi, 3.2rem) * var(--t-title-size, 1));
  line-height: 1.05;
  color: var(--t-title-color, var(--color-primary-strong));
}
.ir__list {
  position: relative;
  display: grid;
  gap: 0.4rem;
  width: min(100%, 26rem);
  margin: 0;
  padding: 1.6rem 0 0.6rem;
  list-style: none;
}
/* La estrella de sheriff de la que cuelga la reata. */
.ir__cap {
  position: absolute;
  top: -0.4rem;
  left: 50%;
  z-index: 1;
  width: 2.4rem;
  translate: -50% 0;
}
/* La cuerda: un trenzado hecho con un degradado diagonal repetido. */
.ir__list::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 0.5rem;
  translate: -50% 0;
  border-radius: 0.25rem;
  background: repeating-linear-gradient(
    -55deg,
    #d9b48a 0 0.28rem,
    #b98a5e 0.28rem 0.56rem
  );
  box-shadow: 0 0 0 1px rgb(122 74 54 / 0.18);
}
/* Con "línea que se llena": la reata rosa que baja con el scroll sobre la de cuero. */
.ir__rope-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 0.5rem;
  margin-left: -0.25rem;
  border-radius: 0.25rem;
  transform-origin: 50% 0;
  background: repeating-linear-gradient(
    -55deg,
    color-mix(in srgb, var(--color-primary) 70%, #fff) 0 0.28rem,
    var(--color-primary-strong, var(--color-primary)) 0.28rem 0.56rem
  );
  box-shadow: 0 0 0.35rem color-mix(in srgb, var(--color-primary) 45%, transparent);
}
.ir__stop {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: 0.9rem;
  padding: 0.3rem 0;
  transition: opacity 0.4s;
}
.ir__stop.is-past {
  opacity: 0.45;
}
.ir__shoe {
  position: relative;
  grid-column: 1;
  justify-self: end;
  width: var(--shoe);
  aspect-ratio: 1;
  translate: 50% 0;
  rotate: 5deg;
}
.ir__stop.is-right .ir__shoe {
  grid-column: 2;
  grid-row: 1;
  justify-self: start;
  translate: -50% 0;
  rotate: -5deg;
}
.ir__stop.is-right .ir__label {
  grid-column: 1;
  grid-row: 1;
  padding-inline: 0 calc(var(--shoe) / 2 + 0.5rem);
  text-align: right;
}
.ir__swing {
  position: absolute;
  inset: 0;
  transform-origin: 50% 6%;
  animation: ir-swing calc(3.6s * var(--motion-scale)) ease-in-out infinite;
}
.ir__bow {
  position: absolute;
  left: 50%;
  bottom: -3%;
  width: 40%;
  translate: -50% 0;
}
.ir__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.ir__time {
  position: absolute;
  left: 50%;
  top: 56%;
  display: grid;
  place-items: center;
  width: 54%;
  aspect-ratio: 1;
  translate: -50% -50%;
  border-radius: 50%;
  background: #fff1f4;
  box-shadow: inset 0 0 0 2px #e68aa5;
  font-family: var(--t-time-font, var(--font-button));
  font-weight: 700;
  font-size: calc(clamp(0.66rem, 3cqi, 0.8rem) * var(--t-time-size, 1));
  line-height: 1.1;
  text-align: center;
  color: var(--t-time-color, var(--color-primary-strong));
}
.ir__label {
  grid-column: 2;
  margin: 0;
  padding-inline: calc(var(--shoe) / 2 + 0.5rem) 0;
  text-align: left;
  font-family: var(--t-activity-font, var(--font-serif));
  font-weight: 600;
  font-size: calc(clamp(1.05rem, 5cqi, 1.35rem) * var(--t-activity-size, 1));
  line-height: 1.2;
  color: var(--t-activity-color, var(--color-text));
}
.ir__stop.is-now .ir__time {
  background: var(--color-primary);
  color: #fff;
}
.ir__stop.is-now .ir__label {
  color: var(--color-primary-strong);
}
.ir:not(.ir--drop) .ir__stop[data-cascade] .ir__shoe {
  animation: ir-drop calc(0.8s * var(--motion-scale)) calc(var(--i) * 0.2s * var(--motion-scale)) both
    cubic-bezier(0.3, 1.5, 0.5, 1);
}
/* Tenue y arriba hasta que la reata llega; luego cae y rebota. La actividad aparece con ella. */
.ir--drop .ir__stop:not(.is-lit) .ir__shoe {
  opacity: 0.25;
  transform: translateY(-1.6rem) scale(0.9);
}
.ir--drop .ir__stop .ir__label {
  transition: opacity calc(0.5s * var(--motion-scale)) ease-out,
    transform calc(0.5s * var(--motion-scale)) ease-out;
}
.ir--drop .ir__stop:not(.is-lit) .ir__label {
  opacity: 0.3;
  transform: translateY(0.5rem);
}
.ir--drop .ir__stop.is-lit .ir__shoe {
  animation: ir-hang calc(0.9s * var(--motion-scale)) ease-out both;
}
@keyframes ir-hang {
  0% {
    opacity: 0.25;
    transform: translateY(-1.6rem) scale(0.9);
  }
  45% {
    opacity: 1;
    transform: translateY(0.35rem) scale(1.04);
  }
  70% {
    transform: translateY(-0.15rem) scale(0.99);
  }
  100% {
    opacity: 1;
    transform: none;
  }
}
@keyframes ir-drop {
  from {
    opacity: 0;
    transform: translateY(-1.6rem);
  }
}
@keyframes ir-swing {
  0%,
  100% {
    transform: rotate(-3.5deg);
  }
  50% {
    transform: rotate(3.5deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ir__stop[data-cascade] .ir__shoe,
  .ir--drop .ir__stop.is-lit .ir__shoe,
  .ir__swing {
    animation: none;
  }
}
</style>
