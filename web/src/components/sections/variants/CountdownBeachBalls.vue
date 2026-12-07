<script setup lang="ts">
import { computed } from 'vue'
import { useCountdown } from '@/composables/useCountdown'
import { useEvent } from '@/composables/useEvent'
import { pad2 } from '@/services/countdownService'
import type { ResolvedSection } from '@/types/event'

/**
 * Cuenta regresiva de pelotas de playa (`pelotas`): cuatro pelotas de gajos (días, horas,
 * minutos y segundos) flotando, con el número en su centro blanco y la etiqueta debajo. Cada
 * número salta al cambiar. Debajo, el texto de la sección. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()
const left = useCountdown(() => event.value.starts_at)

const title = computed(() => props.section.title ?? 'Faltan')
const units = computed(() => [
  { value: String(left.value.days), label: 'Días' },
  { value: pad2(left.value.hours), label: 'Horas' },
  { value: pad2(left.value.minutes), label: 'Minutos' },
  { value: pad2(left.value.seconds), label: 'Segundos' },
])
</script>

<template>
  <div class="cp">
    <h2 class="cp__title" data-text="title">{{ title }}</h2>
    <p v-if="left.isOver" class="cp__today">¡Hoy es el gran día!</p>
    <div v-else class="cp__row" role="timer" aria-live="off">
      <div v-for="(unit, i) in units" :key="unit.label" class="cp__item" :class="`cp__item--${i}`">
        <span class="cp__ball">
          <span :key="unit.value" class="cp__number" data-text="digits">{{ unit.value }}</span>
        </span>
        <span class="cp__label" data-text="units">{{ unit.label }}</span>
      </div>
    </div>
    <p v-if="section.text" class="cp__text" data-text="text">{{ section.text }}</p>
  </div>
</template>

<style scoped>
.cp {
  text-align: center;
}
.cp__today {
  font-family: var(--font-script);
  font-size: 2rem;
  color: var(--color-primary-strong);
}
.cp__row {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 1.2rem;
}
.cp__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  flex: 1;
  max-width: 5.6rem;
  animation: cp-bob calc(2.6s * var(--motion-scale)) ease-in-out infinite alternate;
}
.cp__item--1,
.cp__item--3 {
  animation-delay: -1.3s;
}
.cp__ball {
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  background:
    radial-gradient(circle, var(--color-paper) 0 54%, transparent 55%),
    repeating-conic-gradient(var(--color-primary) 0 45deg, #fff 45deg 90deg);
  box-shadow:
    inset 0 -0.4rem 0.7rem rgb(150 20 90 / 0.18),
    var(--shadow-card);
}
.cp__number {
  font-family: var(--t-digits-font, var(--font-serif));
  font-weight: 700;
  font-size: calc(1.5rem * var(--t-digits-size, 1));
  font-variant-numeric: tabular-nums;
  color: var(--t-digits-color, var(--color-primary-strong));
}
.cp__label {
  font-size: calc(0.68rem * var(--t-units-size, 1));
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--t-units-color, var(--color-text));
}
.cp__text {
  margin: 1rem 0 0;
  font-family: var(--t-text-font, var(--font-script));
  font-size: calc(1.3rem * var(--t-text-size, 1));
  color: var(--t-text-color, var(--color-primary));
}
@keyframes cp-bob {
  from {
    translate: 0 0;
  }
  to {
    translate: 0 -0.45rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .cp__item {
    animation: none;
  }
}
</style>
