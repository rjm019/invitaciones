<script setup lang="ts">
/**
 * Un dígito de odómetro: al cambiar, el anterior sale hacia arriba y el nuevo entra desde
 * abajo. Solo se mueve el dígito que cambia (su `key` es el propio número).
 */
defineProps<{ value: string }>()
</script>

<template>
  <span class="od">
    <Transition name="od">
      <span :key="value" class="od__n">{{ value }}</span>
    </Transition>
  </span>
</template>

<style scoped>
.od {
  position: relative;
  display: inline-block;
  width: 0.56em;
  height: 1em;
  overflow: hidden;
  line-height: 1;
  text-align: center;
}
.od__n {
  position: absolute;
  inset: 0;
}
.od-enter-active,
.od-leave-active {
  transition: transform calc(0.45s * var(--motion-scale)) cubic-bezier(0.45, 0.05, 0.35, 1);
}
.od-enter-from {
  transform: translateY(100%);
}
.od-leave-to {
  transform: translateY(-100%);
}
@media (prefers-reduced-motion: reduce) {
  .od-enter-active,
  .od-leave-active {
    transition: none;
  }
  .od-leave-active {
    display: none;
  }
}
</style>
