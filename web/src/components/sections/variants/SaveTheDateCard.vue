<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import FxText from '@/components/ui/FxText.vue'
import { useCountdown } from '@/composables/useCountdown'
import { useEvent } from '@/composables/useEvent'
import { googleCalendarUrl } from '@/services/calendarService'
import { pad2 } from '@/services/countdownService'
import { dateParts, hourMinute, time12h } from '@/services/dateFormatService'
import type { ResolvedSection } from '@/types/event'

/**
 * Fecha en tarjeta con cuenta ("tarjeta-cuenta"): una tarjeta de papel de barba
 * (`paper-card`) con una palabra gigante en foil arriba (`subtitulo`: «XV»; sin él, «XV»
 * solo si el evento es de quince años), debajo el rótulo en versalitas (`titulo`: «Te
 * espero el»), la fila DÍA · número grande · MES, el año y la hora, la cuenta regresiva compacta (días,
 * horas y minutos, sin segundos que salten) y el botón «Guardar la fecha» (`boton`) que
 * agrega el evento al calendario. Todo sale del evento. El foil es un degradado de la paleta
 * (`--color-oro`) recortado a las letras; el efecto de texto de la sección (pan de oro, por
 * ejemplo) corre sobre él, y el brillo `metalico` de la página no lo toca. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()
const left = useCountdown(() => event.value.starts_at)

const label = computed(() => props.section.title ?? 'Te espero el')
const button = computed(() => props.section.button ?? 'Guardar la fecha')
const big = computed(() => props.section.subtitle ?? (event.value.type === 'xv' ? 'XV' : ''))
const parts = computed(() =>
  event.value.starts_at ? dateParts(event.value.starts_at, event.value.timezone) : null,
)
const time = computed(() =>
  event.value.starts_at && props.section.show_time !== false ? time12h(hourMinute(event.value.starts_at, event.value.timezone)) : null,
)
const units = computed(() => [
  { value: String(left.value.days).padStart(3, '0'), label: 'días' },
  { value: pad2(left.value.hours), label: 'h' },
  { value: pad2(left.value.minutes), label: 'min' },
])
const calendarUrl = computed(() =>
  event.value.starts_at
    ? googleCalendarUrl({
        title: [event.value.title, event.value.celebrant.full_name].filter(Boolean).join(' · '),
        startsAt: event.value.starts_at,
        location: [event.value.venue.display_name || event.value.venue.name, event.value.venue.city]
          .filter(Boolean)
          .join(', '),
      })
    : null,
)
</script>

<template>
  <div class="sc">
    <div class="sc__frame">
      <div class="sc__card paper-card">
        <p v-if="big" class="sc__big" data-text="subtitle"><FxText :text="big" :effects="section.effects" /></p>
        <p class="sc__label" data-text="title">
          <FxText :text="label" :effects="section.effects" />
        </p>
        <template v-if="parts">
          <p class="sc__row" :aria-label="`${parts.weekday} ${parts.day} de ${parts.month} de ${parts.year}`">
            <span class="sc__side" aria-hidden="true">{{ parts.weekday }}</span>
            <span class="sc__day" data-text="date" aria-hidden="true">{{ parts.day }}</span>
            <span class="sc__side" aria-hidden="true">{{ parts.month }}</span>
          </p>
          <p class="sc__year" data-text="year">
            {{ parts.year }}<template v-if="time"> · {{ time }}</template>
          </p>
        </template>
        <ul
          v-if="!left.isOver && section.countdown !== false"
          class="sc__count"
          role="timer"
          :aria-label="`Faltan ${left.days} días`"
        >
          <li v-for="u in units" :key="u.label" class="sc__unit">
            <span class="sc__num" data-text="digits">{{ u.value }}</span>
            <span class="sc__unit-label" data-text="units">{{ u.label }}</span>
          </li>
        </ul>
        <a
          v-if="calendarUrl"
          :href="calendarUrl"
          class="sc__button inv-btn"
          data-text="button"
          target="_blank"
          rel="noopener"
        >
          <AppIcon name="calendar-plus" /> {{ button }}
        </a>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sc {
  container-type: inline-size;
  max-width: 26rem;
  margin: 0 auto;
  padding-block: 0.4rem;
}
.sc__frame {
  /* la barba recorta la sombra de afuera: va en este envoltorio */
  filter: drop-shadow(0 1px 1px rgb(60 30 40 / 0.14)) drop-shadow(0 12px 18px rgb(60 30 40 / 0.22));
}
.sc__card {
  display: grid;
  justify-items: center;
  gap: 0.7rem;
  padding: 2.2rem 1.4rem 2.2rem;
  overflow: hidden;
  text-align: center;
  color: var(--color-text);
  background: var(--color-paper, var(--color-surface));
}
.sc__label {
  margin: 0;
  font-family: var(--t-title-font, var(--font-caps));
  font-weight: 500;
  font-size: calc(0.72rem * var(--t-title-size, 1));
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-text));
}
/* La palabra gigante en foil: degradado de la paleta recortado a las letras (el relleno da
   lugar a los remates, que si no se cortan). */
.sc__big {
  margin: 0;
  padding: 0.05em 0.12em 0.12em;
  font-family: var(--t-subtitle-font, var(--font-display));
  font-weight: 500;
  font-size: calc(clamp(6rem, 42cqi, 9rem) * var(--t-subtitle-size, 1));
  line-height: 0.95;
  color: var(--t-subtitle-color, var(--color-oro, var(--color-primary)));
}
/* El degradado va en el texto mismo, no en el párrafo: Safari deja de pintar un recorte a
   las letras que tiene adentro algo animado (el brillo de pan de oro) y el XV desaparecía. */
.sc__big :is(.fxt:not(.fxt--gold-leaf), .fxt__base) {
  background-image: linear-gradient(
    165deg,
    color-mix(in srgb, currentColor 55%, #fff) 0%,
    currentColor 30%,
    color-mix(in srgb, currentColor 70%, #000) 52%,
    color-mix(in srgb, currentColor 70%, #fff) 74%,
    currentColor 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
/* Debajo del XV, la frase («Te espero el») sube un poco hacia él. */
.sc__big + .sc__label {
  margin-top: -0.5rem;
}
.sc__row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 0.8rem;
  width: 100%;
  margin: 0;
}
.sc__side {
  padding: 0.5rem 0;
  border-block: 1px solid color-mix(in srgb, var(--color-text) 40%, transparent);
  font-family: var(--font-caps);
  font-weight: 500;
  font-size: clamp(0.66rem, 3.2cqi, 0.8rem);
  letter-spacing: 0.24em;
  text-transform: uppercase;
}
.sc__day {
  font-family: var(--t-date-font, var(--font-display));
  font-size: calc(clamp(3.6rem, 20cqi, 5rem) * var(--t-date-size, 1));
  line-height: 0.95;
  color: var(--t-date-color, var(--color-text));
}
.sc__year {
  margin: 0;
  font-family: var(--t-year-font, var(--font-caps));
  font-size: calc(0.74rem * var(--t-year-size, 1));
  letter-spacing: 0.26em;
  text-transform: uppercase;
  color: var(--t-year-color, var(--color-text));
}
.sc__count {
  display: flex;
  gap: 1rem;
  margin: 0.3rem 0 0;
  padding: 0;
  list-style: none;
}
.sc__unit {
  display: grid;
  justify-items: center;
}
.sc__num {
  font-family: var(--t-digits-font, var(--font-display));
  font-size: calc(1.5rem * var(--t-digits-size, 1));
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
  color: var(--t-digits-color, var(--color-text));
}
.sc__unit-label {
  font-family: var(--t-units-font, var(--font-caps));
  font-size: calc(0.6rem * var(--t-units-size, 1));
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--t-units-color, var(--color-text));
}
.sc__button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.6rem;
  padding: 0.7rem 1.3rem;
  border: var(--btn-border, 1px solid currentColor);
  border-radius: var(--btn-radius, 2px);
  background: var(--btn-bg, transparent);
  font-family: var(--font-button, var(--font-caps));
  font-weight: 500;
  font-size: 0.7rem;
  letter-spacing: var(--btn-tracking, 0.2em);
  text-transform: var(--btn-case, uppercase);
  text-decoration: var(--btn-decoration, none);
  color: var(--t-button-color, var(--btn-color, var(--color-text)));
  box-shadow: var(--btn-shadow, none);
  clip-path: var(--btn-clip, none);
}
</style>
