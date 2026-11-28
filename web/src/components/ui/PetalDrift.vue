<script setup lang="ts">
import { computed } from 'vue'
import { motionTime } from '@/services/effectsService'
import { petalDrift } from '@/services/petalService'

/**
 * Pétalos sutiles que bajan despacio por toda la pantalla, con el color de la paleta. Cada
 * uno cae meciéndose y gira lento. Solo CSS (transform y opacity), no se puede tocar y quien
 * lo monta no lo pinta con "menos movimiento".
 */
const props = withDefaults(defineProps<{ count?: number; seed?: string }>(), {
  count: 8,
  seed: 'petalos',
})

const petals = computed(() => petalDrift(props.seed, props.count))
</script>

<template>
  <div class="petals" aria-hidden="true">
    <span
      v-for="(p, i) in petals"
      :key="i"
      class="petals__fall"
      :style="{
        left: `${p.left}%`,
        '--sway': `${p.sway}px`,
        animationDuration: motionTime(p.duration),
        animationDelay: motionTime(p.delay),
      }"
    >
      <span
        class="petals__petal"
        :style="{
          width: `${p.size}rem`,
          height: `${p.size * 1.25}rem`,
          opacity: p.opacity,
          '--tilt': `${p.tilt}deg`,
          '--turn': `${p.dir * 360}deg`,
          animationDuration: motionTime(p.spin),
        }"
      />
    </span>
  </div>
</template>

<style scoped>
.petals {
  position: fixed;
  inset: 0;
  z-index: 15;
  overflow: hidden;
  pointer-events: none;
}
/* Cae por toda la pantalla meciéndose; sale y vuelve a entrar por arriba. */
.petals__fall {
  position: absolute;
  top: 0;
  opacity: 0;
  animation: petal-fall calc(20s * var(--motion-scale)) linear infinite both;
}
@keyframes petal-fall {
  0% {
    opacity: 0;
    transform: translate3d(0, -8vh, 0);
  }
  8%,
  88% {
    opacity: 1;
  }
  25% {
    transform: translate3d(var(--sway), 26vh, 0);
  }
  50% {
    transform: translate3d(calc(var(--sway) * -0.8), 52vh, 0);
  }
  75% {
    transform: translate3d(calc(var(--sway) * 0.6), 78vh, 0);
  }
  100% {
    opacity: 0;
    transform: translate3d(calc(var(--sway) * -0.3), 106vh, 0);
  }
}
/* Pétalo de verdad: curvas desiguales y un lado más claro; gira despacio sobre sí mismo. */
.petals__petal {
  display: block;
  border-radius: 82% 14% 78% 18%;
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--color-envelope, var(--color-primary-soft, var(--color-primary))) 45%, #fff) 0%,
    var(--color-envelope, var(--color-primary-soft, var(--color-primary))) 62%,
    color-mix(in srgb, var(--color-envelope, var(--color-primary-soft, var(--color-primary))) 82%, #000) 100%
  );
  rotate: var(--tilt);
  animation: petal-spin calc(9s * var(--motion-scale)) linear infinite;
}
@keyframes petal-spin {
  to {
    transform: rotate(var(--turn));
  }
}

@media (prefers-reduced-motion: reduce) {
  .petals {
    display: none;
  }
}
</style>
