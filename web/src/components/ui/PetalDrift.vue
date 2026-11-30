<script setup lang="ts">
import { computed } from 'vue'
import { motionTime } from '@/services/effectsService'
import { petalDrift, starDrift } from '@/services/petalService'

/**
 * Pétalos sutiles que bajan despacio por toda la pantalla, con el color de la paleta. Cada
 * uno cae meciéndose y gira lento. Solo CSS (transform y opacity), no se puede tocar y quien
 * lo monta no lo pinta con "menos movimiento".
 *
 * Con `shape="stars"` son estrellitas de cuatro puntas en oro (`--color-oro`) que caen más
 * lento y titilan (solo opacity). Con `images` (fotos de estrella, las pone el tema) cada una
 * es una de esas fotos, repartidas entre ellas, de 0.75 a 1.4 rem, que además gira despacio
 * (transform en su envoltorio; sin filtros).
 */
const props = withDefaults(
  defineProps<{ count?: number; seed?: string; shape?: 'petals' | 'stars'; images?: string[] }>(),
  { count: 8, seed: 'petalos', shape: 'petals', images: () => [] },
)

const petals = computed(() =>
  props.shape === 'petals' ? petalDrift(props.seed, props.count) : [],
)
const stars = computed(() => (props.shape === 'stars' ? starDrift(props.seed, props.count) : []))
</script>

<template>
  <div class="petals" :class="{ 'petals--stars': shape === 'stars' }" aria-hidden="true">
    <span
      v-for="(s, i) in stars"
      :key="`s${i}`"
      class="petals__fall"
      :style="{
        left: `${s.left}%`,
        '--sway': `${s.sway}px`,
        animationDuration: motionTime(s.duration),
        animationDelay: motionTime(s.delay),
      }"
    >
      <span
        v-if="images.length"
        class="petals__spin"
        :style="{
          animationDuration: motionTime(s.twinkle * 5),
          animationDirection: i % 2 ? 'reverse' : 'normal',
        }"
      >
        <img
          class="petals__star petals__star--photo"
          :src="images[i % images.length]"
          alt=""
          draggable="false"
          :style="{
            width: `${(s.size * 1.4).toFixed(2)}rem`,
            '--glow': Math.min(1, s.opacity + 0.1).toFixed(2),
            animationDuration: motionTime(s.twinkle),
            animationDelay: motionTime(s.twinkleDelay),
          }"
        />
      </span>
      <span
        v-else
        class="petals__star"
        :style="{
          width: `${s.size}rem`,
          height: `${s.size}rem`,
          '--glow': s.opacity,
          animationDuration: motionTime(s.twinkle),
          animationDelay: motionTime(s.twinkleDelay),
        }"
      />
    </span>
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

/* Estrellita de cuatro puntas: quieta de forma, solo cambia su opacidad. */
.petals__star {
  display: block;
  background: var(--color-oro, var(--color-accent));
  clip-path: polygon(50% 0, 59% 41%, 100% 50%, 59% 59%, 50% 100%, 41% 59%, 0 50%, 41% 41%);
  opacity: var(--glow);
  animation: petal-twinkle calc(3s * var(--motion-scale)) ease-in-out infinite;
}
@keyframes petal-twinkle {
  50% {
    opacity: calc(var(--glow) * 0.25);
  }
}
/* En foto: la foto titila y su envoltorio gira. */
.petals__spin {
  display: block;
  animation: petal-turn calc(15s * var(--motion-scale)) linear infinite;
}
@keyframes petal-turn {
  to {
    transform: rotate(360deg);
  }
}
.petals__star--photo {
  height: auto;
  max-width: none;
  background: none;
  clip-path: none;
}

@media (prefers-reduced-motion: reduce) {
  .petals {
    display: none;
  }
}
</style>
