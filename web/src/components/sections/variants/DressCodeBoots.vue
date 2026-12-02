<script setup lang="ts">
import { computed } from 'vue'
import { useEvent } from '@/composables/useEvent'
import type { ResolvedSection } from '@/types/event'

/**
 * Vestimenta de sombrero y botas (`botas`): un perchero de rancho (tabla de madera con vetas,
 * herrajes en las puntas y tres clavos con brillo) del que cuelgan, de un cordelito trenzado
 * y un moño, un sombrero rosa y un par de botas vaqueras en acuarela, y se mecen cada uno a su
 * ritmo, apenas, desde su clavo. Arriba, el título, el código de vestimenta (`subtitulo`) y la
 * descripción; debajo, "Colores sugeridos" con pastillas de pespunte (si hay) y lo que
 * conviene evitar.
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
      <span class="dk__plank" />
      <span class="dk__bracket dk__bracket--l" />
      <span class="dk__bracket dk__bracket--r" />
      <span class="dk__nail dk__nail--a" />
      <span class="dk__nail dk__nail--b" />
      <span class="dk__nail dk__nail--c" />
      <div class="dk__hang dk__hang--hat">
        <span class="dk__cord" />
        <img v-if="bow" :src="bow" alt="" class="dk__bow" />
        <img v-if="hat" :src="hat" alt="" class="dk__hat" />
      </div>
      <div class="dk__hang dk__hang--boot">
        <span class="dk__cord" />
        <img v-if="bow" :src="bow" alt="" class="dk__bow" />
        <img v-if="boot" :src="boot" alt="" class="dk__boot" />
      </div>
      <div class="dk__hang dk__hang--boot2">
        <span class="dk__cord" />
        <img v-if="bow" :src="bow" alt="" class="dk__bow" />
        <img v-if="boot" :src="boot" alt="" class="dk__boot dk__boot--flip" />
      </div>
    </div>

    <p v-if="colors.length" class="dk__avoid-label">Colores sugeridos</p>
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
  height: 10.4rem;
  margin-top: 0.8rem;
}
/* La tabla: madera con vetas, canto oscuro abajo y sombra sobre la pared. */
.dk__plank {
  position: absolute;
  inset: 0 2% auto;
  height: 1.5rem;
  border-radius: 0.45rem;
  background:
    repeating-linear-gradient(
      178deg,
      transparent 0 0.28rem,
      rgb(90 52 30 / 0.1) 0.28rem 0.34rem,
      transparent 0.34rem 0.55rem
    ),
    radial-gradient(1.2rem 0.4rem at 30% 55%, rgb(90 52 30 / 0.22), transparent 70%),
    radial-gradient(0.9rem 0.3rem at 71% 40%, rgb(90 52 30 / 0.18), transparent 70%),
    linear-gradient(#cf9466, #a8683f);
  box-shadow:
    inset 0 -0.22rem 0 rgb(90 52 30 / 0.35),
    inset 0 0.12rem 0 rgb(255 236 214 / 0.35),
    0 0.45rem 0.7rem rgb(122 74 54 / 0.28);
}
/* Herrajes de fierro en las puntas, con sus dos remaches. */
.dk__bracket {
  position: absolute;
  top: -0.15rem;
  width: 1.3rem;
  height: 1.8rem;
  border-radius: 0.3rem;
  background:
    radial-gradient(circle at 50% 28%, #e9d2b0 0 0.12rem, transparent 0.14rem),
    radial-gradient(circle at 50% 72%, #e9d2b0 0 0.12rem, transparent 0.14rem),
    linear-gradient(#6d4a3a, #4e3428);
  box-shadow: 0 0.2rem 0.3rem rgb(60 36 24 / 0.3);
}
.dk__bracket--l {
  left: 3%;
}
.dk__bracket--r {
  right: 3%;
}
.dk__nail {
  position: absolute;
  top: 0.42rem;
  width: 0.62rem;
  height: 0.62rem;
  translate: -50% 0;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #fff4e2, #d9b98f 55%, #8a6a4a);
  box-shadow: 0 0.08rem 0.12rem rgb(60 36 24 / 0.45);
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
/* El cordelito trenzado del clavo al moño. */
.dk__cord {
  display: block;
  width: 0.24rem;
  height: 1.1rem;
  margin: 0 auto;
  border-radius: 0.12rem;
  background: repeating-linear-gradient(-50deg, #e2b48c 0 0.14rem, #b98a5e 0.14rem 0.28rem);
}
.dk__hang {
  position: absolute;
  top: 0.7rem;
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
  margin: -0.3rem auto -0.5rem;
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
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  outline: 1.5px dashed rgb(255 253 249 / 0.9);
  outline-offset: -0.3rem;
  box-shadow:
    0 0 0 2px #fffdf9,
    0 0 0 3px rgb(122 74 54 / 0.35),
    0 0.25rem 0.45rem rgb(122 74 54 / 0.2);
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
