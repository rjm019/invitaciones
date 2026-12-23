<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import MonthCalendar from '@/components/ui/MonthCalendar.vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { googleCalendarUrl, monthGrid } from '@/services/calendarService'
import { dateParts } from '@/services/dateFormatService'
import { decorOr } from '@/services/decorService'
import type { ResolvedSection } from '@/types/event'

/**
 * Calendario en una hoja de papel ("hoja"): el mes y el año en caligrafía sobre una hoja con
 * su moño arriba, y el día del evento dentro de un corazón relleno. Abajo, el botón que
 * guarda la fecha en Google Calendar; con `hora,NO` (aún no hay hora) lo guarda como evento
 * de todo el día. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const title = computed(() => props.section.title ?? 'Guarda la fecha')
const button = computed(() => props.section.button ?? 'Guardar la fecha')
const bow = computed(() =>
  decorOr(props.section.decor ?? {}, 'bow', resolveAsset.value('mono-marfil.webp')),
)
const parts = computed(() =>
  event.value.starts_at ? dateParts(event.value.starts_at, event.value.timezone) : null,
)
const grid = computed(() =>
  event.value.starts_at ? monthGrid(event.value.starts_at, event.value.timezone) : null,
)
const label = computed(() =>
  parts.value
    ? `Calendario de ${parts.value.month} de ${parts.value.year}: el evento es el ${parts.value.day}`
    : '',
)
const calendarUrl = computed(() =>
  event.value.starts_at
    ? googleCalendarUrl({
        title: [event.value.title, event.value.celebrant.full_name].filter(Boolean).join(' · '),
        startsAt: event.value.starts_at,
        allDay: props.section.show_time === false ? event.value.timezone : undefined,
        location: [event.value.venue.display_name || event.value.venue.name, event.value.venue.city]
          .filter(Boolean)
          .join(', '),
      })
    : null,
)

const root = ref<HTMLElement | null>(null)
const shown = useInView(root)
</script>

<template>
  <div ref="root" class="sh">
    <h2 class="sh__title" data-text="title">{{ title }}</h2>
    <div v-if="grid" class="sh__paper">
      <img v-if="bow" :src="bow" alt="" class="sh__bow" loading="lazy" decoding="async" />
      <p class="sh__month" data-text="date">{{ parts?.month }} {{ parts?.year }}</p>
      <MonthCalendar :grid="grid" :shown="shown" :label="label" class="sh__calendar" />
    </div>
    <a
      v-if="calendarUrl"
      class="sh__add inv-btn"
      data-text="button"
      :href="calendarUrl"
      target="_blank"
      rel="noopener"
    >
      <AppIcon name="calendar-plus" />
      {{ button }}
    </a>
  </div>
</template>

<style scoped>
.sh {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 1.4rem;
  text-align: center;
}
.sh__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.6rem, 13cqi, 3.4rem) * var(--t-title-size, 1));
  line-height: 1;
  color: var(--t-title-color, var(--color-caligrafia));
}
.sh__paper {
  position: relative;
  width: min(100%, 20rem);
  margin-top: 1.6rem;
  padding: 2.6rem 1rem 1.2rem;
  background: var(--color-paper);
  box-shadow: var(--shadow-card);
}
.sh__bow {
  position: absolute;
  left: 50%;
  top: 0;
  width: 38%;
  translate: -50% -48%;
  filter: drop-shadow(0 5px 6px rgb(80 55 35 / 0.22));
}
.sh__month {
  margin: 0 0 0.8rem;
  font-family: var(--t-date-font, var(--font-serif));
  font-size: calc(0.82rem * var(--t-date-size, 1));
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--t-date-color, var(--color-text));
}
/* El día, dentro de un corazón lleno. */
.sh .sh__calendar {
  --color-primary: var(--color-text);
  --line: var(--color-frame);
}
.sh__calendar :deep(.calendar__heart) {
  fill: var(--color-contador);
  stroke: var(--color-contador);
  width: 2.3em;
}
.sh__calendar :deep(.is-event .calendar__day) {
  color: var(--color-paper);
  font-weight: 600;
}
.sh__add {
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
.sh__add:active {
  transform: scale(0.97);
}
</style>
