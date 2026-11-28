<script setup lang="ts">
import { computed } from 'vue'
import { ENGRAVED_ICONS, engravedKeys } from '@/services/engravedIconService'
import type { DressAccessory } from '@/types/event'

/**
 * El accesorio especial de la vestimenta (`accesorio_titulo`, `accesorio_texto`,
 * `accesorio_dibujos`): un recuadro con doble filete pespunteado, la fila de dibujos de línea
 * (sombrero, bota, paliacate, herradura…) que entran uno tras otro cuando `shown` se vuelve
 * verdadero, el título en versalitas y el texto. Toma los colores de la paleta, así que sirve
 * en cualquier diseño de vestimenta y en cualquier tema. Solo transform y opacity; con "menos
 * movimiento" los dibujos ya están en su lugar.
 */
const props = defineProps<{ accessory: DressAccessory; shown: boolean }>()

const drawings = computed(() => engravedKeys(props.accessory.drawings).map((k) => ENGRAVED_ICONS[k]))
</script>

<template>
  <aside class="da" :class="{ 'is-shown': shown }">
    <div v-if="drawings.length" class="da__art" aria-hidden="true">
      <!-- eslint-disable vue/no-v-html -- dibujos constantes del código, sin datos del evento -->
      <svg
        v-for="(d, i) in drawings"
        :key="i"
        class="da__icon"
        :style="{ '--i': i }"
        viewBox="0 0 48 48"
        v-html="d"
      />
      <!-- eslint-enable vue/no-v-html -->
    </div>
    <p v-if="accessory.title" class="da__title" data-text="accessory">{{ accessory.title }}</p>
    <p v-if="accessory.text" class="da__text" data-text="text">{{ accessory.text }}</p>
  </aside>
</template>

<style scoped>
.da {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 0.45rem;
  width: 100%;
  max-width: 20rem;
  margin: 0.9rem auto 0.2rem;
  padding: 1rem 1.1rem 1.1rem;
  text-align: center;
  border: 1px solid color-mix(in srgb, var(--color-primary) 55%, transparent);
  border-radius: 0.35rem;
  background: color-mix(in srgb, var(--color-primary) 7%, transparent);
}
/* el pespunte de adentro, como la costura de una bota */
.da::before {
  content: '';
  position: absolute;
  inset: 0.28rem;
  border: 1px dashed color-mix(in srgb, var(--color-primary) 45%, transparent);
  border-radius: 0.2rem;
  pointer-events: none;
}
.da__art {
  display: flex;
  justify-content: center;
  gap: 0.7rem;
}
.da__icon {
  width: 3.1rem;
  height: 3.1rem;
  overflow: visible;
  fill: none;
  stroke: var(--color-primary-strong, var(--color-primary));
  stroke-width: 1.25;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0;
  transform: translateY(0.6rem) rotate(-8deg) scale(0.8);
}
.is-shown .da__icon {
  opacity: 1;
  transform: none;
  transition:
    transform calc(0.8s * var(--motion-scale)) cubic-bezier(0.3, 1.4, 0.5, 1)
      calc((0.3s + var(--i) * 0.18s) * var(--motion-scale)),
    opacity calc(0.5s * var(--motion-scale)) ease-out calc((0.3s + var(--i) * 0.18s) * var(--motion-scale));
}
.da__title {
  margin: 0;
  font-family: var(--t-accessory-font, var(--font-caps));
  font-size: calc(0.78rem * var(--t-accessory-size, 1));
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--t-accessory-color, var(--color-primary-strong, var(--color-text)));
}
.da__text {
  margin: 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(0.92rem * var(--t-text-size, 1));
  line-height: 1.55;
  color: var(--t-text-color, var(--color-text));
}

@media (prefers-reduced-motion: reduce) {
  .da__icon {
    opacity: 1;
    transform: none;
  }
}
</style>
