<script setup lang="ts">
import { computed, ref } from 'vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { decorOr } from '@/services/decorService'
import ballUrl from '@/themes/_shared/assets/bola-espejos-rosa-sola.webp?url'
import type { ResolvedSection } from '@/types/event'

/**
 * Cierre con letrero de neón ("neon"): la foto de la festejada a sangre (la `imagen` del
 * cierre o la de portada) bajo un velo que oscurece hacia abajo; arriba, una bola de espejos
 * rosa cuelga de un hilo y se mece despacio; abajo, el título (`titulo`) en tubo de neón rosa
 * que se enciende titilando al entrar a la vista, y el subtítulo en versalitas (`texto`). El
 * neón es el mismo texto con un resplandor encima (`::after` con `data-neon`): solo cambia su
 * opacity. Con "menos movimiento" la bola está quieta y el neón, encendido. La bola se cambia
 * con la ranura `bola`. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const root = ref<HTMLElement | null>(null)
const lit = useInView(root, { threshold: 0.4 })

const photo = computed(
  () => resolveAsset.value(props.section.image ?? null) ?? resolveAsset.value(event.value.media?.portrait ?? null),
)
const ball = computed(() => decorOr(props.section.decor, 'disco_ball', ballUrl) ?? ballUrl)
const title = computed(() => props.section.title ?? 'Nos vemos pronto')
</script>

<template>
  <div ref="root" class="cn" :class="{ 'is-lit': lit }">
    <img v-if="photo" class="cn__photo fx-photo" :src="photo" alt="" loading="lazy" decoding="async" />
    <span class="cn__veil" aria-hidden="true" />
    <!-- Donde termina el hilo conductor (si la página lo trae). -->
    <span class="cn__thread-end" data-thread-end aria-hidden="true" />
    <div class="cn__hang" aria-hidden="true">
      <span class="cn__string" />
      <img class="cn__ball" :src="ball" alt="" loading="lazy" decoding="async" />
    </div>
    <div class="cn__copy">
      <h2 class="cn__title" data-text="title" :data-neon="title">{{ title }}</h2>
      <p v-if="section.text" class="cn__text" data-text="text">{{ section.text }}</p>
    </div>
  </div>
</template>

<style scoped>
.cn {
  --neon: var(--color-neon, var(--color-primary));
  container-type: inline-size;
  position: relative;
  display: grid;
  align-items: end;
  max-width: 30rem;
  min-height: 36rem;
  margin: 0 auto;
  overflow: clip;
  isolation: isolate;
  color: #fff;
  background: color-mix(in srgb, var(--color-primary) 50%, var(--color-night, #4a1d31));
}
.cn__photo {
  position: absolute;
  inset: 0;
  z-index: -2;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 22%;
}
/* El velo: apenas arriba (la foto se luce) y muy oscuro abajo, donde se lee el neón. */
.cn__veil {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(
    to bottom,
    color-mix(in srgb, var(--color-night, #4a1d31) 30%, transparent),
    transparent 24%,
    transparent 46%,
    color-mix(in srgb, var(--color-night, #4a1d31) 62%, transparent) 72%,
    color-mix(in srgb, var(--color-night, #4a1d31) 92%, transparent)
  );
}
.cn__thread-end {
  position: absolute;
  top: 0;
  left: 50%;
}

/* La bola colgante: el hilo y la bola se mecen juntos desde arriba (solo transform). */
.cn__hang {
  position: absolute;
  top: 0;
  left: 50%;
  z-index: 1;
  display: grid;
  justify-items: center;
  width: clamp(5.2rem, 26cqi, 7.4rem);
  margin-left: calc(clamp(5.2rem, 26cqi, 7.4rem) / -2);
  transform-origin: 50% 0;
  animation: cn-sway calc(5.4s * var(--motion-scale)) ease-in-out infinite alternate;
  pointer-events: none;
}
.cn__string {
  width: 1px;
  height: clamp(2.4rem, 11cqi, 3.6rem);
  background: linear-gradient(to bottom, rgb(255 255 255 / 0.15), rgb(255 255 255 / 0.85));
}
.cn__ball {
  display: block;
  width: 100%;
  height: auto;
  filter: drop-shadow(0 6px 10px rgb(60 20 40 / 0.4));
}
@keyframes cn-sway {
  from {
    transform: rotate(-3deg);
  }
  to {
    transform: rotate(3deg);
  }
}
:global(.section.is-idle) .cn__hang {
  animation-play-state: paused;
}

.cn__copy {
  position: relative;
  z-index: 2;
  display: grid;
  justify-items: center;
  gap: 0.8rem;
  padding: 0 1.4rem 2.6rem;
  text-align: center;
}
/* El tubo de neón: el texto tenue siempre; el resplandor (::after) se enciende titilando. */
.cn__title {
  position: relative;
  max-width: 12ch;
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(3rem, 16cqi, 4.4rem) * var(--t-title-size, 1));
  line-height: 1.08;
  color: var(--t-title-color, color-mix(in srgb, var(--neon) 28%, #fff));
  text-shadow: 0 0 0.14em color-mix(in srgb, var(--neon) 45%, transparent);
  text-wrap: balance;
}
.cn__title::after {
  content: attr(data-neon);
  position: absolute;
  inset: 0;
  color: inherit;
  text-shadow:
    0 0 0.05em #fff,
    0 0 0.2em var(--neon),
    0 0 0.5em var(--neon),
    0 0 1.1em color-mix(in srgb, var(--neon) 70%, transparent);
  opacity: 0;
  pointer-events: none;
}
.cn.is-lit .cn__title::after {
  animation: cn-on calc(1.7s * var(--motion-scale)) linear forwards;
}
@keyframes cn-on {
  0% {
    opacity: 0;
  }
  8% {
    opacity: 0.95;
  }
  13% {
    opacity: 0.1;
  }
  22% {
    opacity: 1;
  }
  28% {
    opacity: 0.35;
  }
  38%,
  100% {
    opacity: 1;
  }
}
.cn__text {
  margin: 0;
  font-family: var(--t-text-font, var(--font-caps));
  font-weight: 500;
  font-size: calc(0.7rem * var(--t-text-size, 1));
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--t-text-color, rgb(255 255 255 / 0.92));
}

@media (prefers-reduced-motion: reduce) {
  .cn__hang {
    animation: none;
  }
  .cn__title::after {
    opacity: 1;
    animation: none !important;
  }
}
</style>
