<script setup lang="ts">
import { computed } from 'vue'
import { useEvent } from '@/composables/useEvent'
import { hourMinute, time12h } from '@/services/dateFormatService'
import type { ResolvedSection } from '@/types/event'

/**
 * Ubicación en caligrafía ("caligrafia"): sin tarjetas ni íconos. Antetítulo en versalitas
 * (`titulo`), el nombre del lugar grande en letra de pluma, la dirección y, si el lugar la
 * trae, la hora; abajo, el botón al mapa. Con varios lugares van uno debajo del otro. Sirve
 * en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()

const title = computed(() => props.section.title ?? 'Celebra con nosotros en')
const button = computed(() => props.section.button ?? 'Ver ubicación')

const places = computed(() => {
  const source = props.section.places ?? event.value.locations
  if (source.length) {
    return source.map((l) => ({
      label: l.label,
      name: l.name,
      time: l.time ? time12h(l.time) : null,
      address: l.address,
      maps_url: l.maps_url,
    }))
  }
  const venue = event.value.venue
  return [
    {
      label: '',
      name: venue.display_name || venue.name,
      time:
        props.section.show_time !== false && event.value.starts_at
          ? time12h(hourMinute(event.value.starts_at, event.value.timezone))
          : null,
      address: [venue.address, venue.city].filter(Boolean).join(', '),
      maps_url: venue.maps_url,
    },
  ]
})
</script>

<template>
  <div class="lc">
    <h2 class="lc__title" data-text="title">{{ title }}</h2>
    <div v-for="(place, i) in places" :key="i" class="lc__place" data-cascade>
      <p v-if="place.label" class="lc__label" data-text="label">{{ place.label }}</p>
      <p class="lc__name" data-text="place">{{ place.name }}</p>
      <p v-if="place.address" class="lc__detail" data-text="detail">{{ place.address }}</p>
      <p v-if="place.time" class="lc__detail" data-text="detail">{{ place.time }}</p>
      <a
        v-if="place.maps_url"
        class="lc__button inv-btn"
        data-text="button"
        :href="place.maps_url"
        target="_blank"
        rel="noopener"
        >{{ button }}</a
      >
    </div>
  </div>
</template>

<style scoped>
.lc {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 1rem;
  padding-top: 1.5rem;
  text-align: center;
}
.lc__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-serif));
  font-weight: 400;
  font-size: calc(clamp(0.68rem, 3cqi, 0.8rem) * var(--t-title-size, 1));
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-text));
}
.lc__place {
  display: grid;
  justify-items: center;
  gap: 0.35rem;
}
.lc__label {
  margin: 0;
  font-family: var(--t-label-font, var(--font-serif));
  font-style: italic;
  font-size: calc(0.95rem * var(--t-label-size, 1));
  color: var(--t-label-color, var(--color-tinta-suave));
}
.lc__name {
  margin: 0;
  max-width: 9em;
  padding: 0 0.2em 0.15em;
  font-family: var(--t-place-font, var(--font-script));
  font-size: calc(clamp(2.6rem, 14cqi, 3.6rem) * var(--t-place-size, 1));
  line-height: 0.95;
  text-wrap: balance;
  color: var(--t-place-color, var(--color-caligrafia));
}
.lc__detail {
  margin: 0;
  max-width: 17rem;
  font-family: var(--t-detail-font, var(--font-serif));
  font-size: calc(0.92rem * var(--t-detail-size, 1));
  line-height: 1.45;
  text-wrap: balance;
  color: var(--t-detail-color, var(--color-text));
}
.lc__button {
  margin-top: 0.8rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: min(100%, 15.5rem);
  min-height: 2.9rem;
  padding: 0.6rem 1.4rem;
  border-radius: 999px;
  background: var(--color-primary);
  color: var(--color-on-button, #fdfbf8);
  box-shadow: var(--shadow-button);
  font-family: var(--t-button-font, var(--font-button));
  font-size: calc(0.8rem * var(--t-button-size, 1));
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  text-decoration: none;
  transition:
    transform calc(0.15s * var(--motion-scale)) ease,
    opacity calc(0.15s * var(--motion-scale)) ease;
}
.lc__button:active {
  transform: scale(0.97);
}
</style>
