<script setup lang="ts">
import { computed, ref } from 'vue'
import PhotoViewer from '@/components/ui/PhotoViewer.vue'
import { useEvent } from '@/composables/useEvent'
import { galleryItems } from '@/services/galleryService'
import type { ResolvedSection } from '@/types/event'

/**
 * Galería en tiras de cabina ("tiras"): las fotos, a color, repartidas en dos tiras de papel
 * ladeadas, como recién salidas de una cabina. Cada foto se abre completa en el visor.
 * Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { resolveAsset } = useEvent()

const title = computed(() => props.section.title ?? null)
const photos = computed(() => galleryItems(props.section.photos, resolveAsset.value))
// La primera tira se lleva la de más cuando el número es impar.
const strips = computed(() => {
  const list = photos.value.map((photo, index) => ({ photo, index }))
  const half = Math.ceil(list.length / 2)
  return [list.slice(0, half), list.slice(half)].filter((s) => s.length)
})
const opened = ref<number | null>(null)
</script>

<template>
  <div class="gs">
    <h2 v-if="title" class="gs__title" data-text="title">{{ title }}</h2>
    <p v-if="section.subtitle" class="gs__subtitle" data-text="subtitle">{{ section.subtitle }}</p>
    <div class="gs__strips">
      <div v-for="(strip, s) in strips" :key="s" class="gs__strip" data-cascade>
        <button
          v-for="{ photo, index } in strip"
          :key="photo.src"
          type="button"
          class="gs__item"
          :aria-label="photo.caption || `Ver foto ${index + 1}`"
          @click="opened = index"
        >
          <img
            :src="photo.src"
            :srcset="photo.srcset"
            :sizes="photo.srcset ? '(min-width: 34rem) 12rem, 42vw' : undefined"
            :alt="photo.caption"
            loading="lazy"
            decoding="async"
          />
        </button>
      </div>
    </div>
    <PhotoViewer v-model:index="opened" :photos="photos" @close="opened = null" />
  </div>
</template>

<style scoped>
.gs {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 0.6rem;
  text-align: center;
}
.gs__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.6rem, 13cqi, 3.4rem) * var(--t-title-size, 1));
  line-height: 1.05;
  color: var(--t-title-color, var(--color-caligrafia));
}
.gs__subtitle {
  margin: 0;
  font-family: var(--t-subtitle-font, var(--font-serif));
  font-size: calc(0.9rem * var(--t-subtitle-size, 1));
  color: var(--t-subtitle-color, var(--color-text));
}
.gs__strips {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  gap: 4%;
  width: min(100%, 27rem);
  margin-top: 1rem;
}
.gs__strip {
  display: grid;
  flex: 0 1 44%;
  gap: 0.4rem;
  padding: 0.5rem 0.5rem 1.6rem;
  background: var(--color-paper);
  box-shadow: var(--shadow-card);
  rotate: calc(-3deg * var(--tilt-scale, 1));
}
.gs__strip + .gs__strip {
  margin-top: 2.6rem;
  rotate: calc(3.5deg * var(--tilt-scale, 1));
}
.gs__item {
  display: block;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}
.gs__item img {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}
.gs__item:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
</style>
