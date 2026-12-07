<script setup lang="ts">
import { computed, ref } from 'vue'
import { useEvent } from '@/composables/useEvent'
import { usePointerLayers } from '@/composables/usePointerLayers'
import { splitHeadline } from '@/services/headlineService'
import type { ResolvedSection } from '@/types/event'

/**
 * Frase en letrero de spa (`spa`): un letrero rosa redondeado cuelga de un cordón con su
 * gancho; el arranque del mensaje («Girls only! 💕») va en manuscrita grande y el resto en
 * letra de lectura. Abajo, toallas enrolladas con flor; a los lados, la bata y la mascarilla
 * de pepino, y una flor en la esquina. El letrero se mece apenas y las capas siguen al dedo o
 * al cursor (`usePointerLayers`). Con "menos movimiento" queda quieto. Sirve en cualquier
 * tema: los colores salen de la paleta.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { resolveAsset } = useEvent()
const message = computed(() => splitHeadline(props.section.text ?? props.section.title ?? ''))
const title = computed(() => (props.section.text ? (props.section.title ?? '') : ''))
const art = (file: string) => resolveAsset.value(file) ?? ''
const root = ref<HTMLElement | null>(null)
usePointerLayers(root)
</script>

<template>
  <figure ref="root" class="qs">
    <span class="qs__layer qs__layer--robe" style="--d: -0.7" aria-hidden="true">
      <img :src="art('bata-spa.svg')" alt="" class="qs__deco" />
    </span>
    <span class="qs__layer qs__layer--mask" style="--d: -0.5" aria-hidden="true">
      <img :src="art('mascarilla-pepino.svg')" alt="" class="qs__deco" />
    </span>

    <div class="qs__layer qs__layer--sign" style="--d: 0.4">
      <div class="qs__hang">
        <svg class="qs__cord" viewBox="0 0 200 60" aria-hidden="true">
          <path d="M30 60 100 8 170 60" />
          <circle cx="100" cy="8" r="7" />
        </svg>
        <blockquote class="qs__sign">
          <img :src="art('flor-tropical.svg')" alt="" class="qs__flower" aria-hidden="true" />
          <p v-if="title" class="qs__title" data-text="title">{{ title }}</p>
          <p class="qs__text" data-text="text">
            <span v-if="message.lead" class="qs__lead">{{ message.lead }}</span>
            <span class="qs__rest">{{ message.rest }}</span>
          </p>
        </blockquote>
      </div>
    </div>

    <span class="qs__layer qs__layer--towels" style="--d: 0.8" aria-hidden="true">
      <img :src="art('toallas-flor.svg')" alt="" class="qs__deco" />
    </span>
  </figure>
</template>

<style scoped>
.qs {
  container-type: inline-size;
  position: relative;
  display: grid;
  justify-items: center;
  margin: 0 auto;
  padding: 1rem 0 0.5rem;
  max-width: 28rem;
}
.qs__layer {
  translate: calc(var(--px, 0) * var(--d) * 0.8rem) calc(var(--py, 0) * var(--d) * 0.5rem);
}
.qs__layer--sign {
  position: relative;
  z-index: 2;
  width: min(76cqi, 21rem);
}
.qs__hang {
  transform-origin: 50% 0;
  animation: qs-sway calc(5s * var(--motion-scale)) ease-in-out infinite alternate;
}
.qs__cord {
  display: block;
  width: 46%;
  margin: 0 auto -0.2rem;
  overflow: visible;
}
.qs__cord path {
  fill: none;
  stroke: var(--color-primary-strong);
  stroke-width: 3.5;
  stroke-linecap: round;
}
.qs__cord circle {
  fill: var(--color-paper, #fff);
  stroke: var(--color-primary-strong);
  stroke-width: 3.5;
}
.qs__sign {
  position: relative;
  margin: 0;
  padding: 2.2rem 1.8rem 2.4rem;
  border-radius: 2rem;
  background:
    radial-gradient(circle at 18% 12%, rgb(255 255 255 / 0.7), transparent 45%),
    linear-gradient(170deg, var(--color-paper, #fff3f7), var(--color-primary-soft));
  box-shadow:
    0 0 0 0.3rem #fff,
    0 0 0 0.5rem var(--color-primary),
    var(--shadow-card);
  text-align: center;
}
.qs__flower {
  position: absolute;
  left: -1.1rem;
  top: -1.3rem;
  width: 3.6rem;
  rotate: 14deg;
}
.qs__title {
  margin: 0 0 0.6rem;
  font-family: var(--t-title-font, var(--font-caps));
  font-weight: 700;
  font-size: calc(0.78rem * var(--t-title-size, 1));
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-accent-strong));
}
.qs__text {
  display: grid;
  gap: 1rem;
  margin: 0;
}
.qs__lead {
  font-family: var(--font-script);
  font-size: calc(clamp(2.1rem, 10.5cqi, 2.8rem) * var(--t-text-size, 1));
  line-height: 1.2;
  color: var(--color-primary-strong);
}
.qs__rest {
  font-family: var(--t-text-font, var(--font-serif));
  font-weight: 600;
  font-size: calc(1.05rem * var(--t-text-size, 1));
  line-height: 1.7;
  color: var(--t-text-color, var(--color-text));
}
.qs__layer--robe,
.qs__layer--mask,
.qs__layer--towels {
  position: absolute;
  z-index: 1;
  pointer-events: none;
}
.qs__deco {
  display: block;
  width: 100%;
  height: auto;
  animation: qs-bob calc(4.2s * var(--motion-scale)) ease-in-out infinite alternate;
}
.qs__layer--robe {
  left: 0;
  top: 52%;
  z-index: 3;
  width: min(17cqi, 4.6rem);
}
.qs__layer--mask {
  right: 0;
  top: 8%;
  z-index: 3;
  width: min(15cqi, 4.2rem);
}
.qs__layer--mask .qs__deco {
  animation-delay: -1.8s;
}
.qs__layer--towels {
  position: relative;
  z-index: 3;
  width: min(32cqi, 8.4rem);
  margin-top: -1.6rem;
}
.qs__layer--towels .qs__deco {
  animation: none;
}
@keyframes qs-sway {
  from {
    rotate: -1.6deg;
  }
  to {
    rotate: 1.6deg;
  }
}
@keyframes qs-bob {
  from {
    translate: 0 0;
    rotate: -6deg;
  }
  to {
    translate: 0 -0.4rem;
    rotate: 5deg;
  }
}
@media (prefers-reduced-motion: reduce) {
  .qs__hang,
  .qs__deco {
    animation: none;
  }
}
</style>
