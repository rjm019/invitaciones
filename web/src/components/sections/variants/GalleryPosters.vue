<script setup lang="ts">
import { computed, ref } from 'vue'
import PhotoViewer from '@/components/ui/PhotoViewer.vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { galleryItems } from '@/services/galleryService'
import type { ResolvedSection } from '@/types/event'

/**
 * Galería de carteles de rancho (`cartel`): cada foto va en un marco de madera de cuero
 * clavado en las esquinas, con una estrella de sheriff en una orilla y un moño rosa en la
 * otra, apenas girada (alternan) como pegada en la pared de un establo. En celular van dos por
 * fila, con el pie de foto (si hay) en una tira de papel debajo. Al llegar, los marcos caen
 * escalonados con un rebote corto. Cada foto es un botón que abre el visor. Con "menos
 * movimiento" quedan quietos. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { resolveAsset } = useEvent()

const title = computed(() => props.section.title ?? null)
const photos = computed(() => galleryItems(props.section.photos, resolveAsset.value))
const star = computed(() => resolveAsset.value('estrella-sheriff.svg'))
const bow = computed(() => resolveAsset.value('lazo-rosa.svg'))
const opened = ref<number | null>(null)

const root = ref<HTMLElement | null>(null)
const inView = useInView(root, { threshold: 0.1 })
</script>

<template>
  <div ref="root" class="gp" :class="{ 'is-in': inView }">
    <h2 v-if="title" class="gp__title" data-text="title">{{ title }}</h2>
    <p v-if="section.subtitle" class="gp__subtitle" data-text="subtitle">{{ section.subtitle }}</p>
    <ul class="gp__board">
      <li
        v-for="(photo, i) in photos"
        :key="photo.src"
        class="gp__item"
        :class="i % 2 ? 'is-right' : 'is-left'"
        :style="{ '--i': i % 8 }"
      >
        <button
          type="button"
          class="gp__frame"
          :aria-label="photo.caption || `Ver foto ${i + 1}`"
          @click="opened = i"
        >
          <img
            :src="photo.src"
            :srcset="photo.srcset"
            :sizes="photo.srcset ? '(min-width: 34rem) 14rem, 46vw' : undefined"
            :alt="photo.caption"
            class="gp__img fx-photo"
            loading="lazy"
            decoding="async"
          />
          <img v-if="star" :src="star" alt="" class="gp__star" />
          <img v-if="bow" :src="bow" alt="" class="gp__bow" />
        </button>
        <span v-if="photo.caption" class="gp__caption" data-text="caption">{{ photo.caption }}</span>
      </li>
    </ul>
    <PhotoViewer v-model:index="opened" :photos="photos" @close="opened = null" />
  </div>
</template>

<style scoped>
.gp {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: var(--space-2);
  max-width: 36rem;
  margin: 0 auto;
  text-align: center;
}
.gp__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.2rem, 11.5cqi, 3.2rem) * var(--t-title-size, 1));
  line-height: 1.1;
  color: var(--t-title-color, var(--color-primary-strong));
}
.gp__subtitle {
  margin: -0.4rem 0 0;
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-size: calc(0.86rem * var(--t-subtitle-size, 1));
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--color-text));
}
.gp__board {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.6rem 1rem;
  width: 100%;
  margin: 0;
  padding: 0.6rem 0.4rem 0;
  list-style: none;
}
.gp__item {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 0.5rem;
  opacity: 0;
}
.gp.is-in .gp__item {
  opacity: 1;
  animation: gp-drop calc(0.7s * var(--motion-scale)) calc(var(--i) * 0.14s * var(--motion-scale)) both
    cubic-bezier(0.3, 1.4, 0.5, 1);
}
.gp__item.is-left {
  rotate: -2.4deg;
}
.gp__item.is-right {
  rotate: 2deg;
  margin-top: 0.9rem;
}
.gp__frame {
  position: relative;
  display: block;
  width: 100%;
  padding: 0.55rem;
  border: 0;
  border-radius: 0.25rem;
  background: linear-gradient(145deg, #c28559, #a2683f);
  box-shadow:
    0 0.5rem 0.9rem rgb(122 74 54 / 0.3),
    inset 0 0 0 1px rgb(255 255 255 / 0.25);
  cursor: pointer;
}
.gp__img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  border-radius: 0.1rem;
}
.gp__star {
  position: absolute;
  left: -0.7rem;
  top: -0.8rem;
  width: 2rem;
  rotate: -12deg;
}
.gp__bow {
  position: absolute;
  right: -0.8rem;
  bottom: -0.7rem;
  width: 2.5rem;
  rotate: 10deg;
}
.gp__caption {
  padding: 0.2rem 0.7rem;
  background: #fffdf9;
  box-shadow: 0 0.15rem 0.35rem rgb(122 74 54 / 0.2);
  font-family: var(--t-caption-font, var(--font-serif));
  font-size: calc(0.95rem * var(--t-caption-size, 1));
  color: var(--t-caption-color, var(--color-text));
}
@keyframes gp-drop {
  from {
    opacity: 0;
    transform: translateY(-1.6rem);
  }
}
@media (prefers-reduced-motion: reduce) {
  .gp.is-in .gp__item {
    animation: none;
  }
}
</style>
