<script setup lang="ts">
import { computed } from 'vue'
import { useCountdown } from '@/composables/useCountdown'
import { useEvent } from '@/composables/useEvent'
import { pad2 } from '@/services/countdownService'
import type { ResolvedSection } from '@/types/event'

/**
 * Cuenta regresiva de banderines de feria (`banderines`): una cuerda cuelga en curva de lado
 * a lado y de ella cuelgan cuatro banderines triangulares (días, horas, minutos y segundos),
 * cada uno de un acabado de la paleta (rosa claro, vichy, rosa pálido y rosa), prendido con un
 * moñito, con el número grande y su etiqueta. Cada número salta al cambiar y cada banderín se
 * mece apenas, desde la cuerda, a su ritmo. Debajo, el texto de la sección (si lo hay). Con
 * "menos movimiento" quedan quietos. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const bow = computed(() => resolveAsset.value('lazo-rosa.svg'))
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
  <div class="cu">
    <h2 class="cu__title" data-text="title">{{ title }}</h2>
    <p v-if="left.isOver" class="cu__today">¡Hoy es el gran día!</p>
    <div v-else class="cu__row" role="timer" aria-live="off">
      <svg class="cu__rope" viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 2Q50 14 100 2" />
      </svg>
      <div v-for="(unit, i) in units" :key="unit.label" class="cu__flag" :class="`cu__flag--${i}`">
        <img v-if="bow" :src="bow" alt="" class="cu__knot" aria-hidden="true" />
        <div class="cu__cloth">
          <span :key="unit.value" class="cu__number" data-text="digits">{{ unit.value }}</span>
          <span class="cu__label" data-text="units">{{ unit.label }}</span>
        </div>
        <span class="cu__sr">{{ unit.value }} {{ unit.label }}</span>
      </div>
    </div>
    <p v-if="section.text" class="cu__text" data-text="text">{{ section.text }}</p>
  </div>
</template>

<style scoped>
.cu {
  container-type: inline-size;
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  text-align: center;
}
.cu__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.2rem, 11cqi, 3.2rem) * var(--t-title-size, 1));
  line-height: 1.05;
  color: var(--t-title-color, var(--color-primary-strong));
}
.cu__row {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(0.2rem, 1.6cqi, 0.7rem);
  width: min(100cqi, 34rem);
  padding-top: 1.6rem;
}
.cu__rope {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 1.4rem;
  overflow: visible;
}
.cu__rope path {
  fill: none;
  stroke: var(--color-accent, #b98a5e);
  stroke-width: 2.6;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
}
.cu__flag {
  --c: color-mix(in srgb, var(--color-primary, #e68aa5) 62%, #fff);
  position: relative;
  display: grid;
  justify-items: center;
  transform-origin: 50% 0;
  animation: cu-sway calc(4s * var(--motion-scale)) ease-in-out infinite;
}
.cu__flag--0 {
  translate: 0 0.25rem;
}
.cu__flag--1 {
  --c:
    linear-gradient(90deg, color-mix(in srgb, var(--color-primary, #e68aa5) 40%, transparent) 50%, transparent 0)
      0 0 / 0.8rem 0.8rem,
    linear-gradient(color-mix(in srgb, var(--color-primary, #e68aa5) 40%, transparent) 50%, transparent 0) 0 0 /
      0.8rem 0.8rem,
    var(--color-paper, #fff8f2);
  animation-delay: -1.1s;
  translate: 0 0.55rem;
}
.cu__flag--2 {
  --c: var(--color-primary-soft, #f9d6e0);
  animation-delay: -2.2s;
  translate: 0 0.55rem;
}
.cu__flag--3 {
  --c: var(--color-primary, #e68aa5);
  animation-delay: -3.1s;
  translate: 0 0.25rem;
}
/* El banderín: un triángulo que cuelga, con el número en la parte ancha. */
.cu__cloth {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: 0.1rem;
  width: 100%;
  padding: 0.7rem 0 2.1rem;
  background: var(--c);
  clip-path: polygon(0 0, 100% 0, 100% 48%, 50% 100%, 0 48%);
  filter: drop-shadow(0 0.2rem 0.25rem rgb(122 74 54 / 0.3));
}
.cu__knot {
  position: absolute;
  top: -0.85rem;
  left: 50%;
  z-index: 1;
  width: clamp(1.4rem, 7cqi, 2rem);
  translate: -50% 0;
}
.cu__number {
  display: inline-block;
  animation: cu-pop calc(0.45s * var(--motion-scale)) cubic-bezier(0.3, 1.6, 0.5, 1) both;
  font-family: var(--t-digits-font, var(--font-caps));
  font-size: calc(clamp(1.5rem, 8.6cqi, 2.6rem) * var(--t-digits-size, 1));
  font-variant-numeric: lining-nums tabular-nums;
  line-height: 1;
  color: var(--t-digits-color, #7a4a36);
}
.cu__label {
  font-family: var(--t-units-font, var(--font-button));
  font-weight: 700;
  font-size: calc(clamp(0.5rem, 2.5cqi, 0.72rem) * var(--t-units-size, 1));
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--t-units-color, #7a4a36);
}
.cu__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.cu__today,
.cu__text {
  max-width: 26rem;
  margin: 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(1.1rem * var(--t-text-size, 1));
  line-height: 1.5;
  color: var(--t-text-color, var(--color-text));
}
@keyframes cu-sway {
  0%,
  100% {
    transform: rotate(-2deg);
  }
  50% {
    transform: rotate(2deg);
  }
}
@keyframes cu-pop {
  from {
    opacity: 0;
    transform: translateY(-0.4rem) scale(0.7);
  }
}
@media (prefers-reduced-motion: reduce) {
  .cu__flag,
  .cu__number {
    animation: none;
  }
}
</style>
