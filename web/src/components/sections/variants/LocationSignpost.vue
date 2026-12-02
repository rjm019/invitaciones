<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useEvent } from '@/composables/useEvent'
import { hourMinute, time12h } from '@/services/dateFormatService'
import { placeCalendarUrl } from '@/services/locationService'
import type { ResolvedSection } from '@/types/event'

/**
 * Ubicación de letrero de rancho (`letrero`): cada lugar es un poste de madera con tres
 * tablones rosa y de cuero, con la punta en flecha y clavos: el de arriba lleva la etiqueta
 * ("Recepción"), el del centro el nombre del lugar y el de abajo la hora. Bajo el poste, la
 * dirección, la foto (si hay) y los botones "Ver ubicación" y, si la sección lo pide,
 * "Agregar al calendario". Los tablones entran de lado, escalonados, y una estrella de sheriff
 * remata el poste. Con "menos movimiento" ya están en su lugar. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const title = computed(() => props.section.title ?? 'Ubicación')
const button = computed(() => props.section.button ?? 'Ver ubicación')
const star = computed(() => resolveAsset.value('estrella-sheriff.svg'))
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
  <div class="ls">
    <h2 class="ls__title" data-text="title">{{ title }}</h2>

    <article v-for="(place, i) in places" :key="i" class="ls__place">
      <div class="ls__post" aria-hidden="true">
        <img v-if="star" :src="star" alt="" class="ls__star" />
        <span class="ls__pole" />
      </div>
      <div class="ls__boards">
        <p class="ls__board ls__board--a" style="--i: 0" data-text="label">
          {{ place.label || 'Te esperamos en' }}
        </p>
        <h3 class="ls__board ls__board--b" style="--i: 1" data-text="place">{{ place.name }}</h3>
        <p v-if="place.time" class="ls__board ls__board--c" style="--i: 2" data-text="detail">
          {{ place.time }}
        </p>
      </div>

      <figure v-if="place.photo" class="ls__photo">
        <img :src="place.photo" :alt="place.name" class="ls__img fx-photo" loading="lazy" decoding="async" />
      </figure>
      <p v-if="place.city || place.address" class="ls__address" data-text="detail">
        <span v-if="place.address">{{ place.address }}</span>
        <span v-if="place.city">{{ place.city }}</span>
      </p>

      <div v-if="place.maps_url || place.calendarUrl" class="ls__buttons">
        <a
          v-if="place.maps_url"
          :href="place.maps_url"
          class="ls__button inv-btn"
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
          class="ls__button inv-btn"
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
.ls {
  container-type: inline-size;
  display: grid;
  justify-items: center;
  gap: var(--space-3);
  text-align: center;
}
.ls__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.2rem, 11cqi, 3.2rem) * var(--t-title-size, 1));
  line-height: 1.05;
  color: var(--t-title-color, var(--color-primary-strong));
}
.ls__place {
  position: relative;
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  width: min(100%, 26rem);
  padding-top: 3.4rem;
}
/* El poste va detrás de los tablones, de la estrella hasta abajo. */
.ls__post {
  position: absolute;
  top: 0;
  left: 50%;
  bottom: 0;
  width: 1.1rem;
  translate: -50% 0;
  z-index: 0;
}
.ls__pole {
  position: absolute;
  inset: 2.2rem 0 auto;
  height: 11rem;
  border-radius: 0.3rem;
  background: linear-gradient(90deg, #a2683f, #c28559 55%, #94603a);
}
.ls__star {
  position: absolute;
  left: 50%;
  top: 0;
  width: 2.6rem;
  translate: -50% 0;
}
.ls__boards {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 0.55rem;
  width: 100%;
  margin-top: 0.4rem;
}
.ls__board {
  position: relative;
  margin: 0;
  padding: 0.7rem 2.2rem 0.7rem 1.4rem;
  font-family: var(--t-detail-font, var(--font-caps));
  letter-spacing: 0.08em;
  text-transform: uppercase;
  line-height: 1.2;
  color: #fff7f2;
  box-shadow: 0 0.25rem 0.5rem rgb(122 74 54 / 0.25);
  animation: ls-in calc(0.7s * var(--motion-scale)) calc(var(--i) * 0.18s * var(--motion-scale)) both
    cubic-bezier(0.2, 0.9, 0.3, 1.15);
}
/* Cada tablón termina en punta de flecha: unos miran a un lado y otros al otro. */
.ls__board--a {
  width: 84%;
  justify-self: start;
  font-size: calc(0.85rem * var(--t-label-size, 1));
  background: #d98ba2;
  clip-path: polygon(0 0, 92% 0, 100% 50%, 92% 100%, 0 100%);
  rotate: -1.2deg;
}
.ls__board--b {
  width: 96%;
  justify-self: center;
  font-family: var(--t-place-font, var(--font-script));
  font-size: calc(clamp(1.7rem, 8.6cqi, 2.4rem) * var(--t-place-size, 1));
  letter-spacing: 0.01em;
  text-transform: none;
  padding-block: 0.5rem;
  background: #b9764f;
  clip-path: polygon(8% 0, 100% 0, 100% 100%, 8% 100%, 0 50%);
  rotate: 0.8deg;
  padding-inline: 2.2rem 1.4rem;
}
.ls__board--c {
  width: 70%;
  justify-self: end;
  font-size: calc(1.1rem * var(--t-detail-size, 1));
  background: #e9a3b7;
  clip-path: polygon(0 0, 92% 0, 100% 50%, 92% 100%, 0 100%);
  rotate: -0.6deg;
}
.ls__photo {
  margin: 0;
  width: min(80%, 18rem);
  padding: 0.4rem;
  background: #fffdf9;
  box-shadow: 0 0.4rem 0.9rem rgb(122 74 54 / 0.22);
  rotate: 1.5deg;
}
.ls__img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}
.ls__address {
  display: grid;
  gap: 0.15rem;
  margin: 0;
  font-family: var(--t-detail-font, var(--font-serif));
  font-size: calc(1.05rem * var(--t-detail-size, 1));
  color: var(--t-detail-color, var(--color-text));
}
.ls__buttons {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.6rem;
}
.ls__button {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.55rem 1.1rem;
  border: var(--btn-border, 1px solid var(--color-primary));
  border-radius: var(--btn-radius, 999px);
  background: var(--btn-bg, transparent);
  font-family: var(--t-button-font, var(--font-button, var(--font-caps)));
  font-size: calc(0.8rem * var(--t-button-size, 1));
  letter-spacing: var(--btn-tracking, 0.12em);
  text-transform: var(--btn-case, uppercase);
  text-decoration: var(--btn-decoration, none);
  color: var(--t-button-color, var(--btn-color, var(--color-text)));
  box-shadow: var(--btn-shadow, none);
}
/* Los iconos del botón van del tamaño de la letra. */
.ls__button :deep(.app-icon) {
  width: 1.1em;
  height: 1.1em;
}
@keyframes ls-in {
  from {
    opacity: 0;
    transform: translateX(-2.4rem);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ls__board {
    animation: none;
  }
}
</style>
