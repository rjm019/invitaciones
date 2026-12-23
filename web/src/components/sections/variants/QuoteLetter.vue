<script setup lang="ts">
import { computed } from 'vue'
import type { ResolvedSection } from '@/types/event'

/**
 * Frase larga repartida como una carta (`carta`). Cada renglón del texto es una parte: el
 * primero abre en letra pequeña, el segundo va grande en caligrafía, los de en medio se leen
 * en serif y el último cierra en versalitas. Con un solo renglón sale como párrafo.
 */
const props = defineProps<{ section: ResolvedSection }>()

const parts = computed(() => {
  const lines = (props.section.text ?? props.section.title ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length < 2) return { lead: '', highlight: '', body: lines, closing: '' }
  const [lead = '', highlight = '', ...rest] = lines
  const closing = rest.length > 1 ? (rest.pop() ?? '') : ''
  return { lead, highlight, body: rest, closing }
})
</script>

<template>
  <blockquote class="ql">
    <p v-if="parts.lead" class="ql__lead" data-text="text">{{ parts.lead }}</p>
    <p v-if="parts.highlight" class="ql__highlight" data-text="text">{{ parts.highlight }}</p>
    <svg v-if="parts.highlight" class="ql__divider" viewBox="0 0 120 16" aria-hidden="true">
      <path class="ql__rule" d="M4 8h42M74 8h42" />
      <path class="ql__heart" d="M60 14C48 7 53-1 60 5c7-6 12 2 0 9Z" />
    </svg>
    <p v-for="(line, i) in parts.body" :key="i" class="ql__body" data-text="text">{{ line }}</p>
    <p v-if="parts.closing" class="ql__closing" data-text="text">{{ parts.closing }}</p>
  </blockquote>
</template>

<style scoped>
.ql {
  display: grid;
  justify-items: center;
  gap: 1rem;
  max-width: 22rem;
  margin: 0 auto;
  text-align: center;
  text-wrap: balance;
}
.ql p {
  margin: 0;
}
.ql__lead,
.ql__body {
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(clamp(0.95rem, 4.3cqi, 1.05rem) * var(--t-text-size, 1));
  line-height: 1.75;
  color: var(--t-text-color, var(--color-text));
}
.ql__lead {
  max-width: 16rem;
  font-style: italic;
}
.ql__highlight {
  margin-block: -0.4rem !important;
  font-family: var(--font-script);
  font-size: calc(clamp(2.1rem, 11cqi, 2.8rem) * var(--t-text-size, 1));
  line-height: 1.2;
  color: var(--color-caligrafia, var(--color-accent));
}
.ql__divider {
  width: 7.5rem;
  height: 1rem;
}
.ql__rule {
  fill: none;
  stroke: var(--color-accent, currentColor);
  stroke-width: 1;
}
.ql__heart {
  fill: var(--color-contador, var(--color-primary));
}
.ql__closing {
  max-width: 19rem;
  margin-top: 0.6rem !important;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(clamp(0.7rem, 3.2cqi, 0.78rem) * var(--t-text-size, 1));
  font-weight: 500;
  line-height: 2.1;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--t-text-color, var(--color-text));
}
</style>
