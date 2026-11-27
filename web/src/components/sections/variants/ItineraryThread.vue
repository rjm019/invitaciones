<script setup lang="ts">
import { computed } from 'vue'
import LiveItineraryBanner from '@/components/ui/LiveItineraryBanner.vue'
import { useEvent } from '@/composables/useEvent'
import { useLiveItinerary } from '@/composables/useLiveItinerary'
import { time12h } from '@/services/dateFormatService'
import type { ResolvedSection } from '@/types/event'

/**
 * Itinerario en hilo ("hilo"): un hilo vertical de oro rosa con un punto por momento. A la
 * izquierda la hora en serif grande y a la derecha la actividad en versalitas con mucho
 * tracking. Arriba, el rótulo en versalitas (`titulo`), el título en serif y un filete; una
 * ramita de gypsophila asoma en la esquina (la pone la piel de la tarjeta de barba, `deckle`).
 * Con "en vivo", el día del evento marca el momento actual (punto relleno) y atenúa lo pasado.
 * Sin animaciones. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()

const items = computed(() => event.value.itinerary)
const title = computed(() => props.section.title ?? 'Itinerario')
const { live } = useLiveItinerary(
  () => items.value,
  () => event.value.starts_at,
  () => event.value.timezone,
  () => !!props.section.live,
)
</script>

<template>
  <div class="ith">
    <h2 class="ith__title" data-text="title">{{ title }}</h2>
    <span class="ith__rule" aria-hidden="true" />
    <LiveItineraryBanner :state="live" :moments="items" />
    <ol class="ith__list">
      <li
        v-for="(item, i) in items"
        :key="`${item.time}-${item.label}`"
        class="ith__row"
        :class="{ 'is-past': live?.past[i], 'is-now': live?.current === i }"
      >
        <time class="ith__time" data-text="time" :datetime="item.time">{{ time12h(item.time) }}</time>
        <span class="ith__dot" aria-hidden="true" />
        <span class="ith__label" data-text="activity">{{ item.label }}</span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.ith {
  container-type: inline-size;
  display: grid;
  justify-items: center;
  gap: 1rem;
  max-width: 26rem;
  margin: 0 auto;
  text-align: center;
}
.ith__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-serif));
  font-weight: 400;
  font-size: calc(clamp(1.9rem, 9cqi, 2.6rem) * var(--t-title-size, 1));
  line-height: 1.1;
  color: var(--t-title-color, var(--color-text));
}
.ith__rule {
  width: 3.5rem;
  height: 1px;
  background: var(--color-oro, var(--color-accent));
}
.ith__list {
  position: relative;
  display: grid;
  gap: 1.5rem;
  width: 100%;
  margin: 0.6rem 0 0;
  padding: 0;
  list-style: none;
}
/* El hilo vertical que une los puntos. */
.ith__list::before {
  content: '';
  position: absolute;
  top: 0.8rem;
  bottom: 0.8rem;
  left: 50%;
  width: 1px;
  background: linear-gradient(
    to bottom,
    transparent,
    var(--color-oro, var(--color-accent)) 12% 88%,
    transparent
  );
}
.ith__row {
  display: grid;
  grid-template-columns: 1fr 1.6rem 1fr;
  align-items: center;
  gap: 0.2rem;
  transition: opacity calc(0.4s * var(--motion-scale)) ease;
}
.ith__time {
  justify-self: end;
  font-family: var(--t-time-font, var(--font-serif));
  font-size: calc(clamp(1.15rem, 5.4cqi, 1.45rem) * var(--t-time-size, 1));
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--t-time-color, var(--color-text));
}
.ith__dot {
  position: relative;
  z-index: 1;
  width: 0.7rem;
  height: 0.7rem;
  justify-self: center;
  border: 1.5px solid var(--color-oro, var(--color-accent));
  border-radius: 50%;
  background: var(--color-paper, var(--color-surface));
}
.ith__label {
  justify-self: start;
  text-align: left;
  font-family: var(--t-activity-font, var(--font-caps));
  font-weight: 500;
  font-size: calc(0.72rem * var(--t-activity-size, 1));
  letter-spacing: 0.2em;
  line-height: 1.5;
  text-transform: uppercase;
  color: var(--t-activity-color, var(--color-text));
}
.ith__row.is-past {
  opacity: 0.45;
}
.ith__row.is-now .ith__dot {
  background: var(--color-oro, var(--color-accent));
}
@media (prefers-reduced-motion: reduce) {
  .ith__row {
    transition: none;
  }
}
</style>
