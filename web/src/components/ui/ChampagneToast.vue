<script setup lang="ts">
/**
 * Dos copas de champaña que brindan, dibujadas con una sola línea fina (toman el color de
 * `currentColor`, así que siguen la paleta de la invitación). En el choque de las copas titila
 * una chispa (solo opacity; quieta con "menos movimiento"). Sirve en cualquier tema.
 */
defineProps<{ size?: string }>()
</script>

<template>
  <svg
    class="toast"
    :style="size ? { width: size } : undefined"
    viewBox="0 0 120 100"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <g transform="translate(38 92) rotate(16)">
      <path d="M-9 -80 C-10 -58 -5 -41 0 -35 C5 -41 10 -58 9 -80" />
      <ellipse cx="0" cy="-80" rx="9" ry="2.2" />
      <path d="M0 -35 V-4 M-12 0 C-9 -5 9 -5 12 0 Z" />
      <path d="M-8.6 -66 Q-4.3 -68 0 -66 T8.6 -66" />
      <circle cx="-2" cy="-55" r="1.2" />
      <circle cx="2.5" cy="-47" r="0.9" />
      <circle cx="0" cy="-60" r="0.8" />
    </g>
    <g transform="translate(82 92) rotate(-16)">
      <path d="M-9 -80 C-10 -58 -5 -41 0 -35 C5 -41 10 -58 9 -80" />
      <ellipse cx="0" cy="-80" rx="9" ry="2.2" />
      <path d="M0 -35 V-4 M-12 0 C-9 -5 9 -5 12 0 Z" />
      <path d="M-8.6 -66 Q-4.3 -68 0 -66 T8.6 -66" />
      <circle cx="2" cy="-53" r="1.2" />
      <circle cx="-2.5" cy="-46" r="0.9" />
      <circle cx="1" cy="-61" r="0.8" />
    </g>
    <g class="toast__spark">
      <path d="M60 3 L61.6 9 L67.5 10.5 L61.6 12 L60 18 L58.4 12 L52.5 10.5 L58.4 9 Z" fill="currentColor" stroke="none" />
      <path d="M47 5 L49 7 M73 5 L71 7 M45 14 H48 M72 14 H75" />
    </g>
  </svg>
</template>

<style scoped>
.toast {
  display: block;
  width: 6.6rem;
  height: auto;
  overflow: visible;
}
.toast__spark {
  transform-box: fill-box;
  transform-origin: center;
  animation: toast-twinkle calc(2.6s * var(--motion-scale)) ease-in-out infinite;
}
@keyframes toast-twinkle {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.25;
  }
}
:global(.section.is-idle) .toast__spark {
  animation-play-state: paused;
}
@media (prefers-reduced-motion: reduce) {
  .toast__spark {
    animation: none;
  }
}
</style>
