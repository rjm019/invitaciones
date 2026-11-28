<script setup lang="ts">
import { computed, useId } from 'vue'
import { useMonogram } from '@/composables/useMonogram'

/**
 * Monograma de la tarjeta. Por defecto (`variant="fine"`) es fino y limpio: las iniciales en
 * versalitas de trazo delgado, espaciadas, sobre una línea finísima con un rombo diminuto al
 * centro; sin sombra ni floreos. Con `variant="flourish"` sale el anterior: la primera inicial
 * en script caligráfica, grande, y la segunda en serif romana cruzándola, con sombra suave.
 * Sin `initials`, salen de la invitación. Estático (nada animado).
 * Tokens: `--monogram-caps-font` (si no, `--font-caps`), `--monogram-script-font` (si no,
 * `--font-script`), `--monogram-font` (si no, `--font-serif`), `--monogram-color` (si no,
 * `--color-primary`).
 */
defineOptions({ name: 'MonogramFlourish' })

const props = withDefaults(
  defineProps<{
    /** Iniciales a mano ("X V"); vacío: las de la invitación. */
    initials?: string
    /** Ancho del dibujo: cualquier medida CSS (el alto sigue la proporción). */
    size?: string
    /** Decorativo: se oculta a los lectores de pantalla (lo normal). */
    decorative?: boolean
    /** `fine`: versalitas finas con línea y rombo (por defecto); `flourish`: el de floreos. */
    variant?: 'fine' | 'flourish'
  }>(),
  { initials: undefined, size: '11rem', decorative: true, variant: 'fine' },
)

const chars = useMonogram(() => props.initials)
const first = computed(() => chars.value[0] ?? '')
const second = computed(() => chars.value[1] ?? '')
const label = computed(() => `Monograma ${chars.value.join(' ')}`)
const uid = useId()

/** Primera letra dibujada a mano (trazos con grosor variable); las demás usan la fuente script. */
const HAND_LETTERS: Record<string, { main: string; loop: string; tail: string; second: string }> = {
  X: {
    main: 'M25,33 C34,40 46,50 55,63 C61,72 65,80 66,90 L71,90 C73,78 69,67 62,57 C54,45 42,37 25,33 Z',
    loop: 'M25,33 C10,30 10,12 24,13 C36,14 36,32 22,38',
    tail: 'M67,90 C76,92 86,88 88,78',
    second: 'M72,28 C58,48 42,66 30,80 C20,90 10,86 14,78 C18,72 28,76 22,86',
  },
}
const hand = computed(() => HAND_LETTERS[first.value.toUpperCase()] ?? HAND_LETTERS.X)
const handDrawn = computed(() => first.value.toUpperCase() in HAND_LETTERS)
const gapId = `monoflourish-gap-${uid}`
</script>

<template>
  <svg
    v-if="first && variant === 'fine'"
    class="monoflourish monoflourish--fine"
    :style="{ width: size }"
    viewBox="0 0 100 40"
    :role="decorative ? undefined : 'img'"
    :aria-hidden="decorative ? 'true' : undefined"
    :aria-label="decorative ? undefined : label"
    focusable="false"
  >
    <text x="54" y="26" font-size="28" text-anchor="middle" class="monoflourish__caps">
      {{ chars.join('') }}
    </text>
    <g class="monoflourish__rule">
      <path d="M18,35.5 H45 M55,35.5 H82" />
      <path d="M50,33.4 L52.1,35.5 L50,37.6 L47.9,35.5 Z" class="monoflourish__gem" />
    </g>
  </svg>
  <svg
    v-else-if="first"
    class="monoflourish"
    :style="{ width: size }"
    viewBox="0 0 100 100"
    :role="decorative ? undefined : 'img'"
    :aria-hidden="decorative ? 'true' : undefined"
    :aria-label="decorative ? undefined : label"
    focusable="false"
  >
    <defs>
      <!-- Recorte: el trazo principal de la X vuelve a pasar por encima de la segunda letra. -->
      <clipPath :id="gapId">
        <rect x="34" y="0" width="40" height="64" />
      </clipPath>
    </defs>
    <g class="monoflourish__art">
      <g v-if="handDrawn" class="monoflourish__hand">
        <path :d="hand.main" />
        <path :d="hand.loop" class="monoflourish__hair" stroke-width="1.6" />
        <path :d="hand.tail" class="monoflourish__hair" stroke-width="1.4" />
        <path :d="hand.second" class="monoflourish__hair" stroke-width="2.6" />
      </g>
      <text
        v-else
        x="44"
        y="84"
        font-size="104"
        text-anchor="middle"
        class="monoflourish__script"
      >
        {{ first }}
      </text>
      <text
        v-if="second"
        x="57"
        y="87"
        font-size="74"
        text-anchor="middle"
        class="monoflourish__serif"
      >
        {{ second }}
      </text>
      <g v-if="second && handDrawn" class="monoflourish__hand" :clip-path="`url(#${gapId})`">
        <path :d="hand.main" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.monoflourish.monoflourish--fine {
  color: var(--monogram-color, var(--color-primary));
}
.monoflourish__caps {
  fill: currentColor;
  font-family: var(--monogram-caps-font, var(--font-caps));
  font-weight: 400;
  letter-spacing: 8px;
}
.monoflourish__rule {
  fill: none;
  stroke: currentColor;
  stroke-width: 0.4;
  stroke-linecap: round;
}
.monoflourish__gem {
  fill: currentColor;
  stroke: none;
}
.monoflourish {
  display: block;
  height: auto;
  overflow: visible;
  color: var(--monogram-color, var(--color-primary));
}
.monoflourish__art {
  filter: drop-shadow(0.6px 1.2px 1px color-mix(in srgb, currentColor 35%, transparent));
}
.monoflourish__hand {
  fill: currentColor;
}
.monoflourish__hair {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
}
.monoflourish__script {
  fill: currentColor;
  font-family: var(--monogram-script-font, var(--font-script));
  font-weight: 400;
}
.monoflourish__serif {
  fill: currentColor;
  font-family: var(--monogram-font, var(--font-serif));
  font-weight: 500;
  stroke: var(--monogram-gap, var(--color-bg, transparent));
  stroke-width: 1.6;
  paint-order: stroke fill;
  stroke-linejoin: round;
}
</style>
