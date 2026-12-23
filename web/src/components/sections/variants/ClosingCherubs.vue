<script setup lang="ts">
import { computed } from 'vue'
import { useEvent } from '@/composables/useEvent'
import { decorOr } from '@/services/decorService'
import type { ResolvedSection } from '@/types/event'

/**
 * Cierre de querubines ("querubines"): el dibujo de línea de dos querubines con un corazón
 * (ranura `querubines`), el texto en versalitas (`texto`: "Invitación formal próximamente…"),
 * la despedida (`titulo`) y los nombres en caligrafía. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const art = computed(() =>
  decorOr(props.section.decor ?? {}, 'cherubs', resolveAsset.value('querubines.svg')),
)
const title = computed(() => props.section.title ?? 'Con cariño')
const names = computed(
  () => event.value.celebrant.short_name || event.value.celebrant.full_name || event.value.title,
)
</script>

<template>
  <div class="ch">
    <img v-if="art" :src="art" alt="" class="ch__art" loading="lazy" decoding="async" />
    <p v-if="section.text" class="ch__text" data-text="text">{{ section.text }}</p>
    <h2 class="ch__title" data-text="title">{{ title }}</h2>
    <p class="ch__names" data-text="signature">{{ names }}</p>
  </div>
</template>

<style scoped>
.ch {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 1.2rem;
  padding-bottom: 1rem;
  text-align: center;
}
.ch__art {
  width: min(72%, 17rem);
  height: auto;
}
.ch__text {
  margin: 0;
  max-width: 18rem;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(0.8rem * var(--t-text-size, 1));
  line-height: 1.7;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  text-wrap: balance;
  color: var(--t-text-color, var(--color-text));
}
.ch__title {
  margin: 2rem 0 -0.6rem;
  font-family: var(--t-title-font, var(--font-serif));
  font-weight: 400;
  font-size: calc(0.72rem * var(--t-title-size, 1));
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-tinta-suave, var(--color-text)));
}
.ch__names {
  margin: 0;
  padding: 0 0.2em;
  font-family: var(--t-signature-font, var(--font-script));
  font-size: calc(clamp(2.2rem, 11cqi, 2.9rem) * var(--t-signature-size, 1));
  line-height: 1.2;
  color: var(--t-signature-color, var(--color-caligrafia, var(--color-primary)));
}
</style>
