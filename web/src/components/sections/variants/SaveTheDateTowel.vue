<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useEvent } from '@/composables/useEvent'
import { googleCalendarUrl } from '@/services/calendarService'
import { dateParts, hourMinute, time12h } from '@/services/dateFormatService'
import type { ResolvedSection } from '@/types/event'

/**
 * Fecha en toalla de playa (`toalla`): una toalla de rayas con flecos, tendida apenas chueca,
 * y sobre ella una tarjeta con el día de la semana, el número grande, el mes y el horario (el
 * `texto` de la sección, p. ej. "de 11:30 a 5:30"; sin él, la hora de inicio). Abajo, el botón
 * que la guarda en el calendario y la pelota que rueda. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const title = computed(() => props.section.title ?? 'Guarda la fecha')
const parts = computed(() =>
  event.value.starts_at ? dateParts(event.value.starts_at, event.value.timezone) : null,
)
const hours = computed(
  () =>
    props.section.text ||
    (event.value.starts_at
      ? time12h(hourMinute(event.value.starts_at, event.value.timezone))
      : ''),
)
const ball = computed(() => resolveAsset.value('pelota-playa.svg'))
const calendarUrl = computed(() =>
  event.value.starts_at
    ? googleCalendarUrl({
        title: event.value.title,
        startsAt: event.value.starts_at,
        location: [event.value.venue.display_name || event.value.venue.name, event.value.venue.city]
          .filter(Boolean)
          .join(', '),
      })
    : null,
)
</script>

<template>
  <div class="tw">
    <h2 class="tw__title" data-text="title">{{ title }}</h2>
    <div v-if="parts" class="tw__towel">
      <div class="tw__card">
        <p class="tw__weekday">{{ parts.weekday }}</p>
        <p class="tw__day" data-text="date">{{ parts.day }}</p>
        <p class="tw__month">{{ parts.month }} {{ parts.year }}</p>
        <p v-if="hours" class="tw__hours" data-text="text">{{ hours }}</p>
      </div>
      <img v-if="ball" :src="ball" alt="" class="tw__ball" />
    </div>
    <a
      v-if="calendarUrl"
      :href="calendarUrl"
      class="tw__button inv-btn"
      data-text="button"
      target="_blank"
      rel="noopener"
    >
      <AppIcon name="calendar-plus" /> {{ section.button ?? 'Guardar la fecha' }}
    </a>
  </div>
</template>

<style scoped>
.tw {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.tw__towel {
  position: relative;
  width: min(100%, 18rem);
  margin: 1.4rem 0 2rem;
  padding: 2rem 1.6rem;
  rotate: -2.5deg;
  border-radius: 0.5rem;
  background: repeating-linear-gradient(
    90deg,
    var(--color-primary) 0 1.5rem,
    #fff 1.5rem 2.1rem,
    var(--color-primary-soft) 2.1rem 3.6rem,
    #fff 3.6rem 4.2rem
  );
  box-shadow: var(--shadow-card);
}
.tw__towel::before,
.tw__towel::after {
  content: '';
  position: absolute;
  inset: auto 0.3rem;
  height: 0.7rem;
  background: repeating-linear-gradient(
    90deg,
    var(--color-primary) 0 0.12rem,
    transparent 0.12rem 0.38rem
  );
}
.tw__towel::before {
  top: -0.7rem;
}
.tw__towel::after {
  bottom: -0.7rem;
}
.tw__card {
  padding: 1rem 0.5rem 1.1rem;
  rotate: 2.5deg;
  border-radius: 1.2rem;
  background: var(--color-paper);
  box-shadow: 0 0.4rem 1rem rgb(150 20 90 / 0.22);
}
.tw__card p {
  margin: 0;
}
.tw__weekday,
.tw__month {
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  font-size: 0.8rem;
}
.tw__day {
  font-family: var(--t-date-font, var(--font-script));
  font-size: calc(5.4rem * var(--t-date-size, 1));
  line-height: 1.15;
  color: var(--t-date-color, var(--color-primary-strong));
}
.tw__hours {
  margin-top: 0.5rem !important;
  font-family: var(--t-text-font, var(--font-script));
  font-size: calc(1.35rem * var(--t-text-size, 1));
  color: var(--t-text-color, var(--color-primary));
}
.tw__ball {
  position: absolute;
  right: -1.6rem;
  bottom: -1.6rem;
  width: 4.2rem;
  height: auto;
  animation: tw-roll calc(3.4s * var(--motion-scale)) ease-in-out infinite alternate;
}
.tw__button {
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
  padding: 0.7rem 1.4rem;
}
@keyframes tw-roll {
  from {
    translate: -0.7rem 0;
    rotate: -40deg;
  }
  to {
    translate: 0.2rem 0;
    rotate: 20deg;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tw__ball {
    animation: none;
  }
}
</style>
