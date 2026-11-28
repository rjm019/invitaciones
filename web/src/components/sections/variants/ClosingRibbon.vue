<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import RibbonBow from '@/components/ui/RibbonBow.vue'
import { useEvent } from '@/composables/useEvent'
import { motionScale } from '@/composables/useMotionScale'
import { useInView } from '@/composables/useInView'
import { useReducedMotion } from '@/composables/useReducedMotion'
import type { ResolvedSection } from '@/types/event'

/**
 * Cierre con listón ("liston"): la foto de la festejada a sangre (la `imagen` del cierre o, si
 * no trae, la de la foto principal de la invitación), con un velo oscuro abajo para que se lea
 * el título en serif grande y blanco (`titulo`: «Gracias por ser parte de este momento») y,
 * debajo, el subtítulo en versalitas (`texto`: «Nos vemos pronto»). Por el costado izquierdo
 * baja un listón vertical de satén al entrar a la vista y, cuando llega, se ata a media altura
 * un moño de listón (`RibbonBow` sólido). Sin foto, el velo se queda sobre el color de la
 * paleta. Solo transform y opacity; con "menos movimiento" el listón ya bajó y está atado.
 * Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const root = ref<HTMLElement | null>(null)
const shown = useInView(root, { threshold: 0.35 })
const reduced = useReducedMotion()

// El moño se ata cuando el listón ya bajó (con menos movimiento, desde el principio).
const tied = ref(false)
let wait = 0
watch(shown, (on) => {
  if (on) wait = window.setTimeout(() => (tied.value = true), 1800 * motionScale())
})
onBeforeUnmount(() => window.clearTimeout(wait))
const knot = computed(() => tied.value || reduced.value)

const photo = computed(
  () => resolveAsset.value(props.section.image ?? null) ?? resolveAsset.value(event.value.media?.portrait ?? null),
)
const title = computed(() => props.section.title ?? 'Gracias por ser parte de este momento')
</script>

<template>
  <div ref="root" class="cr" :class="{ 'is-down': shown || reduced }">
    <img v-if="photo" class="cr__photo fx-photo" :src="photo" alt="" loading="lazy" decoding="async" />
    <span class="cr__veil" aria-hidden="true" />
    <!-- Donde termina el hilo conductor: arriba del listón, que lo continúa. -->
    <span class="cr__thread-end" data-thread-end aria-hidden="true" />
    <div class="cr__ribbon" aria-hidden="true">
      <span class="cr__band" />
      <RibbonBow class="cr__bow" :tied="knot" size="5rem" solid />
    </div>
    <div class="cr__copy">
      <h2 class="cr__title" data-text="title">{{ title }}</h2>
      <p v-if="section.text" class="cr__text" data-text="text">{{ section.text }}</p>
    </div>
  </div>
</template>

<style scoped>
.cr {
  --bow-color: var(--color-accent, var(--color-primary));
  container-type: inline-size;
  position: relative;
  display: grid;
  align-items: end;
  max-width: 30rem;
  min-height: 34rem;
  margin: 0 auto;
  overflow: clip;
  isolation: isolate;
  color: #fff;
  background: color-mix(in srgb, var(--color-primary) 55%, var(--color-night, #4a1d31));
}
.cr__photo {
  position: absolute;
  inset: 0;
  z-index: -2;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 25%;
}
/* El velo oscuro de abajo, para que el título blanco se lea sobre cualquier foto. */
.cr__veil {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(
    to bottom,
    transparent 38%,
    color-mix(in srgb, var(--color-night, #4a1d31) 55%, transparent) 68%,
    color-mix(in srgb, var(--color-night, #4a1d31) 88%, transparent)
  );
}
.cr__copy {
  position: relative;
  z-index: 2;
  display: grid;
  justify-items: center;
  gap: 0.9rem;
  padding: 0 1.6rem 2.4rem;
  text-align: center;
}
.cr__title {
  max-width: 14ch;
  margin: 0;
  font-family: var(--t-title-font, var(--font-serif));
  font-weight: 400;
  font-size: calc(clamp(2rem, 9.6cqi, 2.8rem) * var(--t-title-size, 1));
  line-height: 1.12;
  color: var(--t-title-color, #fff);
  text-shadow: 0 2px 14px rgb(0 0 0 / 0.35);
  text-wrap: balance;
}
.cr__text {
  margin: 0;
  font-family: var(--t-text-font, var(--font-caps));
  font-weight: 500;
  font-size: calc(0.7rem * var(--t-text-size, 1));
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--t-text-color, rgb(255 255 255 / 0.9));
}

/* El listón vertical de satén por el costado izquierdo, con el moño atado a media altura. */
.cr__thread-end {
  position: absolute;
  left: calc(11% + 0.8rem);
  top: 0;
  width: 0;
  height: 0;
}
.cr__ribbon {
  position: absolute;
  inset: 0 auto 0 11%;
  z-index: 1;
  width: 1.6rem;
  pointer-events: none;
  /* baja desde arriba, solo con transform */
  transform: translateY(-101%);
  will-change: transform;
}
.cr__band {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--bow-color) 76%, #000),
    color-mix(in srgb, var(--bow-color) 68%, #fff) 34%,
    var(--bow-color) 64%,
    color-mix(in srgb, var(--bow-color) 76%, #000)
  );
  box-shadow: 0 0 7px rgb(0 0 0 / 0.3);
}
.cr__bow {
  position: absolute;
  left: 50%;
  top: 52%;
  translate: -50% -50%;
}
.is-down .cr__ribbon {
  transform: translateY(0);
  transition: transform calc(2.2s * var(--motion-scale)) cubic-bezier(0.3, 0.6, 0.25, 1)
    calc(0.2s * var(--motion-scale));
}

@media (prefers-reduced-motion: reduce) {
  .cr__ribbon,
  .is-down .cr__ribbon {
    transform: none;
    transition: none;
  }
}
</style>
