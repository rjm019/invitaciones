<script setup lang="ts">
import { computed } from 'vue'
import { useCountdown } from '@/composables/useCountdown'
import { useEvent } from '@/composables/useEvent'
import { pad2 } from '@/services/countdownService'
import type { ResolvedSection } from '@/types/event'

/**
 * Cuenta regresiva sobre un arco ("arco"): una colina de papel claro que sube desde el pie de
 * la sección y, sobre ella, «Faltan» (`titulo`) y el reloj grande en serif: días : horas :
 * minutos : segundos, cada par con su rótulo en versalitas; abajo, un texto opcional (`texto`).
 * El arco es más ancho que la columna, así que se ve como una curva suave. Sin animaciones
 * propias: cuenta con el avance de segundos del reloj y los efectos de la sección. Sirve en
 * cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()
const left = useCountdown(() => event.value.starts_at)

const title = computed(() => props.section.title ?? 'Faltan')
const units = computed(() => [
  { value: pad2(left.value.days), label: 'días' },
  { value: pad2(left.value.hours), label: 'horas' },
  { value: pad2(left.value.minutes), label: 'min' },
  { value: pad2(left.value.seconds), label: 'seg' },
])
const spoken = computed(
  () =>
    `Faltan ${left.value.days} días, ${left.value.hours} horas, ${left.value.minutes} minutos y ${left.value.seconds} segundos`,
)
</script>

<template>
  <div class="ca">
    <span class="ca__hill" aria-hidden="true" />
    <div class="ca__inner">
      <h2 class="ca__title" data-text="title" data-cascade>{{ title }}</h2>
      <p v-if="left.isOver" class="ca__today" data-text="text">¡Hoy es el gran día!</p>
      <div v-else class="ca__clock" role="timer" aria-live="off" :aria-label="spoken" data-cascade>
        <template v-for="(unit, i) in units" :key="unit.label">
          <span v-if="i" class="ca__sep" aria-hidden="true">:</span>
          <span class="ca__unit">
            <span class="ca__num" data-text="digits">{{ unit.value }}</span>
            <span class="ca__label" data-text="units">{{ unit.label }}</span>
          </span>
        </template>
      </div>
      <p v-if="section.text" class="ca__text" data-text="text" data-cascade>{{ section.text }}</p>
    </div>
  </div>
</template>

<style scoped>
.ca {
  /* Llega a la orilla de la sección: el arco anula el relleno lateral que le deja la franja. */
  --bleed: calc(var(--section-padding-inline, var(--space-2)) + var(--section-gap, 0px));
  container-type: inline-size;
  position: relative;
  margin-inline: calc(var(--bleed) * -1);
  padding-top: clamp(2.4rem, 10vw, 3.4rem);
  overflow-x: clip;
  isolation: isolate;
}
/* La colina: a todo lo ancho de la sección, con la curva suave de un arco bajo. */
.ca__hill {
  position: absolute;
  inset: 0 0 -3rem;
  z-index: -1;
  border-radius: 50% 50% 0 0 / 7rem 7rem 0 0;
  background: linear-gradient(
    to bottom,
    var(--color-paper, #fff),
    color-mix(in srgb, var(--color-paper, #fff) 84%, var(--color-primary-soft))
  );
  box-shadow:
    0 -14px 30px -18px rgb(110 47 76 / 0.3),
    inset 0 1px 0 rgb(255 255 255 / 0.85);
}
.ca__inner {
  display: grid;
  justify-items: center;
  gap: 0.6rem;
  max-width: 30rem;
  margin-inline: auto;
  padding: 1.6rem 0.8rem 2.6rem;
  text-align: center;
}
.ca__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-display));
  font-weight: 500;
  font-size: calc(clamp(2.1rem, 10cqi, 2.9rem) * var(--t-title-size, 1));
  line-height: 1.1;
  color: var(--t-title-color, var(--color-text));
}
.ca__today {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.6rem, 8cqi, 2.2rem);
  color: var(--color-primary-strong);
}
.ca__clock {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: clamp(0.15rem, 1.4cqi, 0.4rem);
  max-width: 100%;
}
.ca__unit {
  display: grid;
  justify-items: center;
  gap: 0.15rem;
}
.ca__num {
  font-family: var(--t-digits-font, var(--font-display));
  font-weight: 500;
  font-size: calc(clamp(2.5rem, 14.5cqi, 4.3rem) * var(--t-digits-size, 1));
  font-variant-numeric: lining-nums tabular-nums;
  line-height: 1;
  color: var(--t-digits-color, var(--color-primary-strong));
}
.ca__sep {
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 12cqi, 3.6rem);
  line-height: 1;
  color: var(--color-primary-soft);
}
.ca__label {
  font-family: var(--t-units-font, var(--font-caps));
  font-size: calc(0.62rem * var(--t-units-size, 1));
  letter-spacing: 0.26em;
  text-transform: uppercase;
  color: var(--t-units-color, var(--color-text));
}
.ca__text {
  margin: 0.4rem 0 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(1.1rem * var(--t-text-size, 1));
  color: var(--t-text-color, var(--color-text));
}
</style>
