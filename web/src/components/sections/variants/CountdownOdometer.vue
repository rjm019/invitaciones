<script setup lang="ts">
import { computed } from 'vue'
import { useCountdown } from '@/composables/useCountdown'
import { useEvent } from '@/composables/useEvent'
import { pad2 } from '@/services/countdownService'
import type { ResolvedSection } from '@/types/event'
import OdometerDigit from './OdometerDigit.vue'

/**
 * Cuenta regresiva de odómetro ("odometro"): `314:21:20:58` en una sola línea, con Días,
 * Horas, Min y Seg debajo de cada grupo; al cambiar, solo gira el dígito que cambia. Se
 * calcula siempre contra la fecha real. Al llegar, "¡Hoy es el gran día!". Sirve en
 * cualquier tema (el color es `--color-contador` o el primario).
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()
const left = useCountdown(() => event.value.starts_at)

const units = computed(() => [
  { value: String(left.value.days), label: 'Días' },
  { value: pad2(left.value.hours), label: 'Horas' },
  { value: pad2(left.value.minutes), label: 'Min' },
  { value: pad2(left.value.seconds), label: 'Seg' },
])
const title = computed(() => props.section.title ?? 'Faltan')
const spoken = computed(
  () =>
    `Faltan ${left.value.days} días, ${left.value.hours} horas, ${left.value.minutes} minutos y ${left.value.seconds} segundos`,
)
</script>

<template>
  <div class="co">
    <h2 class="co__title" data-text="title">{{ title }}</h2>
    <p v-if="left.isOver" class="co__today">¡Hoy es el gran día!</p>
    <div v-else class="co__row" role="timer" aria-live="off" :aria-label="spoken">
      <template v-for="(unit, u) in units" :key="unit.label">
        <span v-if="u" class="co__sep" aria-hidden="true">:</span>
        <span class="co__unit" aria-hidden="true">
          <span class="co__digits" data-text="digits">
            <!-- La llave cuenta desde la derecha: al perder una cifra, las demás no se mueven. -->
            <OdometerDigit
              v-for="(digit, i) in unit.value.split('')"
              :key="unit.value.length - i"
              :value="digit"
            />
          </span>
          <span class="co__label" data-text="units">{{ unit.label }}</span>
        </span>
      </template>
    </div>
    <p v-if="section.text" class="co__text" data-text="text">{{ section.text }}</p>
  </div>
</template>

<style scoped>
.co {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 0.8rem;
  text-align: center;
}
.co__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-serif));
  font-weight: 400;
  font-size: calc(clamp(0.68rem, 3cqi, 0.8rem) * var(--t-title-size, 1));
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-text));
}
.co__row {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  font-family: var(--t-digits-font, var(--font-display));
  font-size: calc(clamp(2.4rem, 14cqi, 3.2rem) * var(--t-digits-size, 1));
  line-height: 1;
  color: var(--t-digits-color, var(--color-contador, var(--color-primary)));
}
.co__unit {
  display: grid;
  justify-items: center;
  gap: 0.5rem;
}
.co__digits {
  display: flex;
}
.co__sep {
  padding: 0 0.08em;
  opacity: 0.7;
}
.co__label {
  font-family: var(--t-units-font, var(--font-serif));
  font-size: calc(0.62rem * var(--t-units-size, 1));
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--t-units-color, var(--color-tinta-suave, var(--color-text)));
}
.co__today,
.co__text {
  margin: 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-style: italic;
  font-size: calc(var(--text-body) * var(--t-text-size, 1));
  color: var(--t-text-color, var(--color-text));
}
.co__today {
  font-size: 1.5rem;
}
</style>
