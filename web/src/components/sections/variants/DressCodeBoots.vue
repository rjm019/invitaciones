<script setup lang="ts">
import { computed } from 'vue'
import { useEvent } from '@/composables/useEvent'
import type { ResolvedSection } from '@/types/event'

/**
 * Vestimenta de sombrero y botas (`botas`): sobre una viga de madera con tres clavos cuelgan
 * del moño un sombrero rosa y un par de botas vaqueras en acuarela, y se mecen cada uno a su
 * ritmo, apenas, desde su clavo. Arriba, el título, el código de vestimenta (`subtitulo`) y la
 * descripción; debajo, los colores sugeridos como pastillas (si hay) y lo que conviene evitar.
 * Con "menos movimiento" quedan colgados y quietos. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const title = computed(() => props.section.title ?? 'Código de vestimenta')
const hat = computed(() => resolveAsset.value('sombrero-rosa.svg'))
const boot = computed(() => resolveAsset.value('bota-vaquera.svg'))
const bow = computed(() => resolveAsset.value('lazo-rosa.svg'))
const colors = computed(() => event.value.dress_code.colors.slice(0, 6))
const restrictions = computed(() => props.section.restrictions ?? [])
</script>

<template>
  <div class="dk">
    <h2 class="dk__title" data-text="title">{{ title }}</h2>
    <p v-if="section.subtitle" class="dk__headline" data-text="subtitle">{{ section.subtitle }}</p>
    <p v-if="section.text" class="dk__text" data-text="text">{{ section.text }}</p>

    <div class="dk__beam" aria-hidden="true">
      <span class="dk__nail dk__nail--a" />
      <span class="dk__nail dk__nail--b" />
      <span class="dk__nail dk__nail--c" />
      <div class="dk__hang dk__hang--hat">
        <img v-if="bow" :src="bow" alt="" class="dk__bow" />
        <img v-if="hat" :src="hat" alt="" class="dk__hat" />
      </div>
      <div class="dk__hang dk__hang--boot">
        <img v-if="bow" :src="bow" alt="" class="dk__bow" />
        <img v-if="boot" :src="boot" alt="" class="dk__boot" />
      </div>
      <div class="dk__hang dk__hang--boot2">
        <img v-if="bow" :src="bow" alt="" class="dk__bow" />
        <img v-if="boot" :src="boot" alt="" class="dk__boot dk__boot--flip" />
      </div>
    </div>

    <ul v-if="colors.length" class="dk__colors" aria-label="Colores sugeridos">
      <li v-for="c in colors" :key="c" :style="{ background: c }" :title="c" />
    </ul>

    <div v-if="restrictions.length" class="dk__avoid">
      <p class="dk__avoid-label">Te pedimos evitar</p>
      <ul class="dk__list">
        <li v-for="(line, i) in restrictions" :key="i">{{ line }}</li>
      </ul>
    </div>

    <a
      v-if="section.link"
      :href="section.link"
      class="dk__button inv-btn"
      data-text="button"
      target="_blank"
      rel="noopener"
    >
      {{ section.button ?? 'Ver ejemplos' }}
    </a>
  </div>
</template>

<style scoped>
.dk {
  container-type: inline-size;
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  text-align: center;
}
.dk__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.2rem, 11cqi, 3.2rem) * var(--t-title-size, 1));
  line-height: 1.05;
  color: var(--t-title-color, var(--color-primary-strong));
}
.dk__headline {
  margin: 0;
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-size: calc(clamp(0.9rem, 4.2cqi, 1.15rem) * var(--t-subtitle-size, 1));
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--color-accent));
}
.dk__text {
  max-width: 26rem;
  margin: 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(1.1rem * var(--t-text-size, 1));
  line-height: 1.5;
  color: var(--t-text-color, var(--color-text));
}
.dk__beam {
  position: relative;
  width: min(100cqi, 26rem);
  height: 10.6rem;
  margin-top: 0.6rem;
}
/* La viga de madera, con vetas apenas marcadas. */
.dk__beam::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  height: 1.1rem;
  border-radius: 0.3rem;
  background:
    repeating-linear-gradient(90deg, transparent 0 2.6rem, rgb(90 52 30 / 0.12) 2.6rem 2.7rem),
    linear-gradient(#c28559, #a2683f);
  box-shadow: 0 0.3rem 0.5rem rgb(122 74 54 / 0.25);
}
.dk__nail {
  position: absolute;
  top: 0.3rem;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: #f1d8b8;
  box-shadow: inset 0 0 0 1px #7a4a36;
  z-index: 2;
}
.dk__nail--a {
  left: 22%;
}
.dk__nail--b {
  left: 54%;
}
.dk__nail--c {
  left: 84%;
}
.dk__hang {
  position: absolute;
  top: 0.55rem;
  translate: -50% 0;
  transform-origin: 50% 0;
  animation: dk-sway calc(4.4s * var(--motion-scale)) ease-in-out infinite;
}
.dk__hang--hat {
  left: 22%;
  width: 7rem;
  animation-delay: -1s;
}
.dk__hang--boot {
  left: 54%;
  width: 4.8rem;
  animation-delay: -2.6s;
}
.dk__hang--boot2 {
  left: 84%;
  width: 4.8rem;
}
.dk__bow {
  display: block;
  width: 2.2rem;
  margin: 0 auto -0.5rem;
  position: relative;
  z-index: 1;
}
.dk__hat,
.dk__boot {
  display: block;
  width: 100%;
  margin-top: 0.4rem;
}
.dk__boot--flip {
  scale: -1 1;
}
.dk__colors {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.dk__colors li {
  width: 1.8rem;
  height: 1.8rem;
  border-radius: 50%;
  box-shadow: 0 0 0 2px #fffdf9, 0 0 0 3px rgb(122 74 54 / 0.35);
}
.dk__avoid-label {
  margin: 0 0 0.2rem;
  font-family: var(--font-caps);
  font-size: 0.8rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--color-accent);
}
.dk__list {
  margin: 0;
  padding: 0;
  list-style: none;
  font-family: var(--font-serif);
  color: var(--color-text);
}
.dk__button {
  display: inline-flex;
  align-items: center;
  padding: 0.55rem 1.1rem;
  border: var(--btn-border, 1px solid var(--color-primary));
  border-radius: var(--btn-radius, 999px);
  background: var(--btn-bg, transparent);
  font-family: var(--t-button-font, var(--font-button, var(--font-caps)));
  font-size: calc(0.8rem * var(--t-button-size, 1));
  letter-spacing: var(--btn-tracking, 0.12em);
  text-transform: var(--btn-case, uppercase);
  text-decoration: var(--btn-decoration, none);
  color: var(--t-button-color, var(--btn-color, var(--color-text)));
  box-shadow: var(--btn-shadow, none);
}
@keyframes dk-sway {
  0%,
  100% {
    transform: rotate(-2.6deg);
  }
  50% {
    transform: rotate(2.6deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .dk__hang {
    animation: none;
  }
}
</style>
