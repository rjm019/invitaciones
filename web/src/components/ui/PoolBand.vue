<script setup lang="ts">
import ballArt from '@/themes/_shared/assets/pelota-playa.svg?url'
import ladderArt from '@/themes/_shared/assets/escalerilla.svg?url'
import flamingoArt from '@/themes/_shared/assets/flamenco-inflable.svg?url'

/**
 * La alberca: una franja de agua con su orilla fucsia, brillos que se deslizan y, si se piden,
 * la escalerilla, la pelota y el flamenco inflable flotando. La usan la portada `flotador`, el
 * efecto `franja_alberca` y cualquier diseño que la quiera. Sirve en cualquier tema (los
 * colores del agua salen de `--color-agua` y `--color-agua-fuerte`). El contenido (slot) va
 * sobre el agua. Solo se mueven translate y rotate.
 */
withDefaults(defineProps<{ ladder?: boolean; ball?: boolean; float?: boolean }>(), {
  ladder: true,
  ball: true,
  float: true,
})
</script>

<template>
  <div class="pool">
    <span class="pool__rim" aria-hidden="true" />
    <span class="pool__water" aria-hidden="true">
      <span class="pool__glint pool__glint--a" />
      <span class="pool__glint pool__glint--b" />
      <span class="pool__glint pool__glint--c" />
    </span>
    <img v-if="ladder" :src="ladderArt" alt="" class="pool__ladder" aria-hidden="true" />
    <img v-if="ball" :src="ballArt" alt="" class="pool__ball" aria-hidden="true" />
    <img v-if="float" :src="flamingoArt" alt="" class="pool__float" aria-hidden="true" />
    <div v-if="$slots.default" class="pool__content"><slot /></div>
  </div>
</template>

<style scoped>
.pool {
  container-type: inline-size;
  position: relative;
  width: 100%;
  min-height: inherit;
}
.pool__water {
  position: absolute;
  inset: 0.55rem 0 0;
  overflow: hidden;
  background: linear-gradient(
    180deg,
    var(--color-agua, #52c3cf),
    var(--color-agua-fuerte, #2fa6bb)
  );
}
.pool__rim {
  position: absolute;
  inset: 0 0 auto;
  height: 0.75rem;
  z-index: 1;
  border-radius: 0 0 50% 50% / 0 0 100% 100%;
  background: linear-gradient(180deg, #fff 0 28%, var(--color-primary, #ef4f96) 28%);
}
.pool__glint {
  position: absolute;
  height: 0.5rem;
  border-radius: 50%;
  background: rgb(255 255 255 / 0.28);
  animation: pool-glint calc(5s * var(--motion-scale)) ease-in-out infinite alternate;
}
.pool__glint--a {
  left: 18%;
  top: 28%;
  width: 24%;
}
.pool__glint--b {
  left: 52%;
  top: 62%;
  width: 30%;
  animation-delay: -2s;
}
.pool__glint--c {
  left: 6%;
  top: 84%;
  width: 18%;
  animation-delay: -4s;
}
.pool__ladder,
.pool__ball,
.pool__float {
  position: absolute;
  z-index: 2;
  height: auto;
  pointer-events: none;
}
.pool__ladder {
  left: 4%;
  top: -2.2rem;
  width: clamp(2.2rem, 11cqi, 3.4rem);
}
.pool__ball {
  left: 7%;
  bottom: 0.6rem;
  width: clamp(2.4rem, 13cqi, 4.2rem);
  animation: pool-bob calc(3.2s * var(--motion-scale)) ease-in-out infinite alternate;
}
.pool__float {
  right: -1%;
  bottom: 0.3rem;
  width: clamp(5.2rem, 30cqi, 9.5rem);
  animation: pool-bob calc(4s * var(--motion-scale)) ease-in-out -1.5s infinite alternate;
}
.pool__content {
  position: relative;
  z-index: 3;
  padding-top: 0.75rem;
}
@keyframes pool-glint {
  from {
    translate: -14% 0;
  }
  to {
    translate: 14% 0;
  }
}
@keyframes pool-bob {
  from {
    translate: 0 0;
    rotate: -5deg;
  }
  to {
    translate: 0 -0.5rem;
    rotate: 5deg;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pool__glint,
  .pool__ball,
  .pool__float {
    animation: none;
  }
}
</style>
