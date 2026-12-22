<script setup lang="ts">
import { computed } from 'vue'
import { useEvent } from '@/composables/useEvent'
import type { ResolvedSection } from '@/types/event'

/**
 * Cierre de retrato ("retrato"): la foto de despedida (la `imagen` del cierre o, sin ella, la de
 * portada) entera y sin nada encima: sin velo, sin adornos ni brillos. Debajo, sobre el papel de
 * la página, el título (`titulo`) en letra de pluma y el texto (`texto`) en versalitas. Nada se
 * mueve; la foto lleva su sitio reservado (2:3) para que la página no salte al cargar. Sirve en
 * cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const photo = computed(
  () => resolveAsset.value(props.section.image ?? null) ?? resolveAsset.value(event.value.media?.portrait ?? null),
)
const title = computed(() => props.section.title ?? 'Nos vemos pronto')
</script>

<template>
  <div class="cp">
    <img v-if="photo" class="cp__photo fx-photo" :src="photo" alt="" loading="lazy" decoding="async" />
    <!-- Donde termina el hilo conductor (si la página lo trae). -->
    <span class="cp__thread-end" data-thread-end aria-hidden="true" />
    <div class="cp__copy">
      <h2 class="cp__title" data-text="title">{{ title }}</h2>
      <p v-if="section.text" class="cp__text" data-text="text">{{ section.text }}</p>
    </div>
  </div>
</template>

<style scoped>
.cp {
  container-type: inline-size;
  position: relative;
  display: grid;
  max-width: 30rem;
  margin: 0 auto;
}
.cp__photo {
  display: block;
  width: 100%;
  aspect-ratio: 2 / 3;
  height: auto;
  object-fit: cover;
  object-position: center 20%;
}
.cp__thread-end {
  position: absolute;
  top: 0;
  left: 50%;
}
.cp__copy {
  display: grid;
  justify-items: center;
  gap: 0.8rem;
  padding: 2rem 1.4rem 2.6rem;
  text-align: center;
}
.cp__title {
  max-width: 14ch;
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.8rem, 15cqi, 4rem) * var(--t-title-size, 1));
  line-height: 1.1;
  color: var(--t-title-color, var(--color-primary-strong, var(--color-primary)));
  text-wrap: balance;
}
.cp__text {
  margin: 0;
  font-family: var(--t-text-font, var(--font-caps));
  font-weight: 500;
  font-size: calc(0.72rem * var(--t-text-size, 1));
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--t-text-color, var(--color-text));
}
</style>
