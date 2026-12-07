<script setup lang="ts">
import { computed } from 'vue'
import { useEvent } from '@/composables/useEvent'
import type { ResolvedSection } from '@/types/event'

/**
 * Vestimenta de alberca (`traje-bano`): un tendedero con pinzas del que cuelgan el traje de
 * baño, una chancla y los lentes de corazón, meciéndose. Arriba el título, el código de
 * vestimenta (`subtitulo`) y la descripción; debajo, los colores sugeridos como flotadores y
 * lo que conviene evitar. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const title = computed(() => props.section.title ?? 'Código de vestimenta')
const items = computed(() =>
  ['chancla.svg', 'traje-bano.svg', 'lentes-corazon.svg'].map((f) => resolveAsset.value(f)),
)
const colors = computed(() => event.value.dress_code.colors.slice(0, 6))
const restrictions = computed(() => props.section.restrictions ?? [])
</script>

<template>
  <div class="ds">
    <h2 class="ds__title" data-text="title">{{ title }}</h2>
    <p v-if="section.subtitle" class="ds__headline" data-text="subtitle">{{ section.subtitle }}</p>
    <p v-if="section.text" class="ds__text" data-text="text">{{ section.text }}</p>

    <div class="ds__line" aria-hidden="true">
      <svg class="ds__rope" viewBox="0 0 100 12" preserveAspectRatio="none">
        <path d="M0 2Q50 14 100 2" />
      </svg>
      <span v-for="(src, i) in items" :key="i" class="ds__hang" :class="`ds__hang--${i}`">
        <span class="ds__pin" />
        <img v-if="src" :src="src" alt="" />
      </span>
    </div>

    <p v-if="colors.length" class="ds__label">Colores sugeridos</p>
    <ul v-if="colors.length" class="ds__colors" aria-label="Colores sugeridos">
      <li v-for="c in colors" :key="c" :style="{ borderColor: c }" :title="c" />
    </ul>

    <div v-if="restrictions.length">
      <p class="ds__label">Te pedimos evitar</p>
      <ul class="ds__list">
        <li v-for="(line, i) in restrictions" :key="i">{{ line }}</li>
      </ul>
    </div>

    <a
      v-if="section.link"
      :href="section.link"
      class="ds__button inv-btn"
      data-text="button"
      target="_blank"
      rel="noopener"
      >{{ section.button ?? 'Ver ejemplos' }}</a
    >
  </div>
</template>

<style scoped>
.ds {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.ds__headline {
  margin: 0;
  font-weight: 700;
}
.ds__text {
  max-width: 20rem;
  margin: 0.6rem 0 0;
  color: var(--t-text-color, var(--color-text));
  font-size: calc(0.98rem * var(--t-text-size, 1));
}
.ds__line {
  position: relative;
  display: flex;
  justify-content: space-around;
  align-items: flex-start;
  width: min(100%, 20rem);
  min-height: 10.5rem;
  margin-top: 1.4rem;
}
.ds__rope {
  position: absolute;
  inset: 0 0 auto;
  width: 100%;
  height: 2.4rem;
  overflow: visible;
}
.ds__rope path {
  fill: none;
  stroke: var(--color-primary-strong);
  stroke-width: 2px;
  vector-effect: non-scaling-stroke;
}
.ds__hang {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 0.7rem;
  transform-origin: 50% 0;
  animation: ds-sway calc(3.2s * var(--motion-scale)) ease-in-out infinite alternate;
}
.ds__hang--1 {
  margin-top: 1.3rem;
  animation-delay: -1.2s;
}
.ds__hang--2 {
  animation-delay: -2.2s;
}
.ds__pin {
  z-index: 1;
  width: 0.55rem;
  height: 1.4rem;
  margin-bottom: -0.5rem;
  border-radius: 0.2rem;
  background: var(--color-agua, #52c3cf);
}
.ds__hang--0 img {
  width: 3.2rem;
}
.ds__hang--1 img {
  width: 6.4rem;
}
.ds__hang--2 img {
  width: 5.2rem;
  margin-top: 0.2rem;
}
.ds__label {
  margin: 1rem 0 0.5rem;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.ds__colors {
  display: flex;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ds__colors li {
  width: 2.4rem;
  height: 2.4rem;
  border: 0.7rem solid;
  border-radius: 50%;
  box-shadow: 0 0 0 1px rgb(150 20 90 / 0.18);
}
.ds__list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ds__button {
  background: var(--btn-bg, var(--button-gradient));
  color: var(--t-button-color, var(--btn-color, var(--color-on-button)));
  font-family: var(--t-button-font, var(--font-button));
  font-weight: 700;
  text-decoration: none;
  border: var(--btn-border, 0);
  border-radius: var(--btn-radius, 999px);
  box-shadow: var(--btn-shadow, none);
  margin-top: 1rem;
  padding: 0.65rem 1.3rem;
}
@keyframes ds-sway {
  from {
    rotate: -5deg;
  }
  to {
    rotate: 5deg;
  }
}
@media (prefers-reduced-motion: reduce) {
  .ds__hang {
    animation: none;
  }
}
</style>
