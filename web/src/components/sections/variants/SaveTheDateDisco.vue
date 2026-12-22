<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import ChampagneToast from '@/components/ui/ChampagneToast.vue'
import { useEvent } from '@/composables/useEvent'
import { googleCalendarUrl } from '@/services/calendarService'
import { decorOr } from '@/services/decorService'
import { dateParts, hourMinute, numericDateParts, time12h } from '@/services/dateFormatService'
import ballStripUrl from '@/themes/_shared/assets/bola-espejos-rosa-giro.webp?url'
import type { ResolvedSection } from '@/types/event'

/**
 * Fecha con bola de espejos ("bola-espejos"): arriba dos copas de champaña que brindan, la frase
 * (`texto`: «Hay noches que se viven una vez…»), y debajo, a la derecha, el día de la semana en
 * versalitas y el día, el mes y el año apilados en números de dos cifras en serif enorme (sale
 * del evento). A la izquierda, asomando por la orilla, una bola de espejos rosa que gira: es una
 * tira de 8 cuadros que corre con `steps()` moviendo solo `transform` (cierra sin costura; con
 * "menos movimiento" queda el primer cuadro). `titulo` es un rótulo opcional arriba de la fecha.
 * El botón «Guardar la fecha» agrega el evento al calendario. La tira se puede cambiar con la
 * ranura `bola_giro` (8 cuadros cuadrados en horizontal). Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()

const strip = computed(() => decorOr(props.section.decor, 'disco_strip', ballStripUrl) ?? ballStripUrl)
const button = computed(() => props.section.button ?? 'Guardar la fecha')
const numeric = computed(() =>
  event.value.starts_at ? numericDateParts(event.value.starts_at, event.value.timezone) : null,
)
const spoken = computed(() => {
  if (!event.value.starts_at) return ''
  const p = dateParts(event.value.starts_at, event.value.timezone)
  return `${p.weekday} ${p.day} de ${p.month} de ${p.year}`
})
const time = computed(() =>
  event.value.starts_at && props.section.show_time !== false
    ? time12h(hourMinute(event.value.starts_at, event.value.timezone))
    : null,
)
const calendarUrl = computed(() =>
  event.value.starts_at
    ? googleCalendarUrl({
        title: [event.value.title, event.value.celebrant.full_name]
          .filter((part, i, all) => !!part && !(i > 0 && all[0]?.includes(part)))
          .join(' · '),
        startsAt: event.value.starts_at,
        location: [event.value.venue.display_name || event.value.venue.name, event.value.venue.city]
          .filter(Boolean)
          .join(', '),
      })
    : null,
)
</script>

<template>
  <div class="sd">
    <ChampagneToast class="sd__toast" data-cascade />
    <p v-if="section.text" class="sd__quote" data-text="text" data-cascade>{{ section.text }}</p>

    <div class="sd__stage">
      <span class="sd__ball" aria-hidden="true">
        <img class="sd__strip" :src="strip" alt="" loading="lazy" decoding="async" />
      </span>
      <div v-if="numeric" class="sd__date" :aria-label="spoken">
        <p v-if="section.title" class="sd__label" data-text="title" aria-hidden="true">{{ section.title }}</p>
        <span class="sd__weekday" aria-hidden="true" data-cascade>{{ numeric.weekday }}</span>
        <span class="sd__num" data-text="date" aria-hidden="true" data-cascade>{{ numeric.day }}</span>
        <span class="sd__num" data-text="date" aria-hidden="true" data-cascade>{{ numeric.month }}</span>
        <span class="sd__num" data-text="date" aria-hidden="true" data-cascade>{{ numeric.year }}</span>
        <p v-if="time" class="sd__time" data-text="year" aria-hidden="true">{{ time }}</p>
      </div>
    </div>

    <a
      v-if="calendarUrl"
      :href="calendarUrl"
      class="sd__button inv-btn"
      data-text="button"
      target="_blank"
      rel="noopener"
    >
      <AppIcon name="calendar-plus" /> {{ button }}
    </a>
  </div>
</template>

<style scoped>
.sd {
  container-type: inline-size;
  position: relative;
  display: grid;
  justify-items: center;
  max-width: 28rem;
  margin: 0 auto;
  padding-block: 0.4rem 0.6rem;
  overflow-x: clip;
  text-align: center;
}
.sd__toast {
  margin-bottom: 0.9rem;
  color: var(--t-title-color, var(--color-primary));
}
.sd__quote {
  max-width: 19em;
  margin: 0 auto 1.4rem;
  padding-inline: 0.6rem;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(clamp(1.2rem, 6cqi, 1.6rem) * var(--t-text-size, 1));
  line-height: 1.32;
  color: var(--t-text-color, var(--color-text));
  text-wrap: balance;
}

/* El escenario: la bola a la izquierda (cortada por la orilla, como en la referencia) y la fecha
   en la columna de la derecha. */
.sd__stage {
  --ball: clamp(11rem, 62cqi, 16rem);
  position: relative;
  display: grid;
  justify-items: end;
  align-items: center;
  width: 100%;
  min-height: calc(var(--ball) * 1.3);
}
.sd__ball {
  position: absolute;
  top: 50%;
  left: 0;
  width: var(--ball);
  height: var(--ball);
  overflow: hidden;
  transform: translateY(-50%);
  pointer-events: none;
}
.sd__strip {
  display: block;
  width: 800%;
  max-width: none;
  height: 100%;
  animation: sd-spin calc(1.2s * var(--motion-scale)) steps(8) infinite;
}
@keyframes sd-spin {
  to {
    transform: translateX(-100%);
  }
}
:global(.section.is-idle) .sd__strip {
  animation-play-state: paused;
}

.sd__date {
  position: relative;
  z-index: 1;
  display: grid;
  justify-items: center;
  width: 54%;
  padding-right: 0.3rem;
}
.sd__label {
  margin: 0 0 0.3rem;
  font-family: var(--t-title-font, var(--font-caps));
  font-size: calc(0.7rem * var(--t-title-size, 1));
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-text));
}
.sd__weekday {
  margin-bottom: 0.3rem;
  font-family: var(--font-caps);
  font-size: clamp(0.82rem, 4.2cqi, 1.1rem);
  font-weight: 500;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--color-text);
}
.sd__num {
  font-family: var(--t-date-font, var(--font-display));
  font-weight: 500;
  font-size: calc(clamp(4.2rem, 27cqi, 7.2rem) * var(--t-date-size, 1));
  font-variant-numeric: lining-nums;
  line-height: 0.88;
  color: var(--t-date-color, var(--color-primary-strong));
}
.sd__time {
  margin: 0.8rem 0 0;
  font-family: var(--t-year-font, var(--font-caps));
  font-size: calc(0.78rem * var(--t-year-size, 1));
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--t-year-color, var(--color-text));
}
.sd__button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 1.6rem;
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

@media (prefers-reduced-motion: reduce) {
  .sd__strip {
    animation: none;
  }
}
</style>
