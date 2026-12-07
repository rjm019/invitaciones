<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useEvent } from '@/composables/useEvent'
import { hourMinute, time12h } from '@/services/dateFormatService'
import { placeCalendarUrl } from '@/services/locationService'
import type { ResolvedSection } from '@/types/event'

/**
 * Ubicación de letrero de alberca (`escalerilla`): cada lugar es un letrero blanco con orilla
 * de agua y una escalerilla encima: etiqueta, nombre, hora, dirección, la foto (si hay) y los
 * botones "Ver ubicación" y, si la sección lo pide, "Agregar al calendario". Sirve en
 * cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const title = computed(() => props.section.title ?? 'Ubicación')
const button = computed(() => props.section.button ?? 'Ver ubicación')
const ladder = computed(() => resolveAsset.value('escalerilla.svg'))
const startTime = computed(() =>
  event.value.starts_at ? time12h(hourMinute(event.value.starts_at, event.value.timezone)) : null,
)

const sourcePlaces = computed(() => props.section.places ?? event.value.locations)
const places = computed(() =>
  sourcePlaces.value.length
    ? sourcePlaces.value.map((l) => ({
        ...l,
        city: '',
        time: l.time ? time12h(l.time) : null,
        calendarUrl: props.section.calendar ? placeCalendarUrl(l, event.value.title) : null,
      }))
    : [
        {
          label: '',
          name: event.value.venue.display_name || event.value.venue.name,
          city: event.value.venue.city,
          time: startTime.value,
          address: event.value.venue.address,
          maps_url: event.value.venue.maps_url,
          photo: event.value.venue.photo,
          calendarUrl: null as string | null,
        },
      ],
)
</script>

<template>
  <div class="le">
    <h2 class="le__title" data-text="title">{{ title }}</h2>

    <article v-for="(place, i) in places" :key="i" class="le__place">
      <img v-if="ladder" :src="ladder" alt="" class="le__ladder" aria-hidden="true" />
      <p class="le__label" data-text="label">{{ place.label || 'Te esperamos en' }}</p>
      <h3 class="le__name" data-text="place">{{ place.name }}</h3>
      <p v-if="place.time" class="le__time" data-text="detail">{{ place.time }}</p>

      <figure v-if="place.photo" class="le__photo">
        <img :src="place.photo" :alt="place.name" class="le__img fx-photo" loading="lazy" decoding="async" />
      </figure>
      <p v-if="place.city || place.address" class="le__address" data-text="detail">
        <span v-if="place.address">{{ place.address }}</span>
        <span v-if="place.city">{{ place.city }}</span>
      </p>

      <div v-if="place.maps_url || place.calendarUrl" class="le__buttons">
        <a
          v-if="place.maps_url"
          :href="place.maps_url"
          class="le__button inv-btn"
          data-text="button"
          target="_blank"
          rel="noopener"
          :aria-label="`${button}: ${place.name}`"
        >
          <AppIcon name="location-dot" /> {{ button }}
        </a>
        <a
          v-if="place.calendarUrl"
          :href="place.calendarUrl"
          class="le__button inv-btn"
          data-text="button"
          target="_blank"
          rel="noopener"
        >
          <AppIcon name="calendar-plus" /> Agregar al calendario
        </a>
      </div>
    </article>
  </div>
</template>

<style scoped>
.le {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.6rem;
  text-align: center;
}
.le__title {
  margin: 0;
}
.le__place {
  position: relative;
  width: min(100%, 20rem);
  margin-top: 2.6rem;
  padding: 2.4rem 1.2rem 1.4rem;
  border: 0.45rem solid var(--color-agua, #52c3cf);
  border-radius: 1.6rem;
  background: var(--color-paper);
  box-shadow:
    inset 0 0 0 0.2rem var(--color-primary-soft),
    var(--shadow-card);
}
.le__ladder {
  position: absolute;
  top: -3rem;
  left: 50%;
  width: 3.4rem;
  height: auto;
  translate: -50% 0;
}
.le__place p {
  margin: 0;
}
.le__label {
  font-size: calc(0.76rem * var(--t-label-size, 1));
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--t-label-color, var(--color-text));
}
.le__name {
  margin: 0.3rem 0;
  font-family: var(--t-place-font, var(--font-script));
  font-weight: 400;
  font-size: calc(2rem * var(--t-place-size, 1));
  line-height: 1.25;
  color: var(--t-place-color, var(--color-primary-strong));
}
.le__time {
  font-weight: 700;
  color: var(--t-detail-color, var(--color-text));
}
.le__photo {
  margin: 0.8rem 0 0;
}
.le__img {
  display: block;
  width: 100%;
  border-radius: 1rem;
}
.le__address {
  display: flex;
  flex-direction: column;
  margin-top: 0.6rem !important;
  font-size: calc(0.95rem * var(--t-detail-size, 1));
  color: var(--t-detail-color, var(--color-text));
}
.le__buttons {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  margin-top: 1rem;
}
.le__button {
  background: var(--btn-bg, var(--button-gradient));
  color: var(--t-button-color, var(--btn-color, var(--color-on-button)));
  font-family: var(--t-button-font, var(--font-button));
  font-weight: 700;
  text-decoration: none;
  border: var(--btn-border, 0);
  border-radius: var(--btn-radius, 999px);
  box-shadow: var(--btn-shadow, none);
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 1.3rem;
}
</style>
