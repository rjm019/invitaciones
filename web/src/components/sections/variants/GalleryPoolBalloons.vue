<script setup lang="ts">
import { computed, ref } from 'vue'
import PhotoViewer from '@/components/ui/PhotoViewer.vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { galleryItems } from '@/services/galleryService'
import type { ResolvedSection } from '@/types/event'

/**
 * Galería con arco de globos (`arco-globos`): arriba, un arco de globos en rosas y blanco;
 * debajo, las fotos en arcos de marco blanco, dos por fila y escalonadas (si son impares, la
 * primera va grande), cada una con un racimito de globos en una esquina. Al llegar entran
 * flotando. Cada foto abre el visor. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { resolveAsset } = useEvent()

const title = computed(() => props.section.title ?? null)
const photos = computed(() => galleryItems(props.section.photos, resolveAsset.value))
const opened = ref<number | null>(null)
const root = ref<HTMLElement | null>(null)
const inView = useInView(root, { threshold: 0.1 })

// Globos del arco: posición (% del ancho, rem de alto), diámetro (rem) y tono.
const ARCH = [
  [2, 3.4, 2.6, 0], [9, 1.9, 3.2, 1], [18, 1.2, 2.4, 2], [26, 0.2, 3.4, 0], [37, 0.5, 2.5, 1],
  [46, 0, 3.1, 2], [56, 0.4, 2.6, 0], [64, 0.1, 3.4, 1], [75, 1.1, 2.5, 2], [83, 1.7, 3.3, 0],
  [92, 3.3, 2.6, 1],
] as const
</script>

<template>
  <div ref="root" class="gb" :class="{ 'is-in': inView }">
    <div class="gb__arch" aria-hidden="true">
      <span
        v-for="([x, y, d, t], i) in ARCH"
        :key="i"
        class="gb__balloon"
        :class="`gb__balloon--${t}`"
        :style="{ left: `${x}%`, top: `${y}rem`, width: `${d}rem` }"
      />
    </div>
    <h2 v-if="title" class="gb__title" data-text="title">{{ title }}</h2>
    <p v-if="section.subtitle" class="gb__subtitle" data-text="subtitle">{{ section.subtitle }}</p>
    <ul class="gb__grid">
      <li
        v-for="(photo, i) in photos"
        :key="photo.src"
        class="gb__item"
        :class="{ 'is-big': i === 0 && photos.length % 2 }"
        :style="{ '--i': i % 8 }"
      >
        <button
          type="button"
          class="gb__frame"
          :aria-label="photo.caption || `Ver foto ${i + 1}`"
          @click="opened = i"
        >
          <img
            :src="photo.src"
            :srcset="photo.srcset"
            :sizes="photo.srcset ? '(min-width: 34rem) 16rem, 60vw' : undefined"
            :alt="photo.caption"
            class="gb__img fx-photo"
            loading="lazy"
            decoding="async"
          />
        </button>
        <span class="gb__bunch" aria-hidden="true"><i /><i /><i /></span>
        <span v-if="photo.caption" class="gb__caption" data-text="caption">{{ photo.caption }}</span>
      </li>
    </ul>
    <PhotoViewer v-model:index="opened" :photos="photos" @close="opened = null" />
  </div>
</template>

<style scoped>
.gb {
  text-align: center;
}
.gb__arch {
  position: relative;
  height: 6rem;
}
.gb__balloon,
.gb__bunch i {
  position: absolute;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(
    circle at 34% 30%,
    rgb(255 255 255 / 0.9) 0 7%,
    var(--gb-tone) 32%,
    color-mix(in srgb, var(--gb-tone) 82%, #7a0045)
  );
  --gb-tone: var(--color-primary);
}
.gb__balloon--1 {
  --gb-tone: var(--color-primary-soft);
}
.gb__balloon--2 {
  --gb-tone: #fff4f9;
}
.gb__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.6rem 0.9rem;
  margin: 1.2rem 0 0;
  padding: 0 0 1.2rem;
  list-style: none;
}
.gb__item {
  position: relative;
  opacity: 0;
}
.gb__item:not(.is-big):nth-child(odd) {
  top: 1.2rem;
}
.gb__item.is-big {
  grid-column: 1 / -1;
  width: 78%;
  justify-self: center;
}
.gb.is-in .gb__item {
  animation: gb-float calc(0.8s * var(--motion-scale)) cubic-bezier(0.3, 1.3, 0.5, 1)
    calc(var(--i) * 0.12s * var(--motion-scale)) both;
}
.gb__frame {
  display: block;
  width: 100%;
  padding: 0.35rem;
  border: 0;
  border-radius: 999px 999px 1rem 1rem;
  background: #fff;
  box-shadow:
    0 0 0 0.18rem var(--color-primary-soft),
    var(--shadow-card);
  cursor: pointer;
}
.gb__img {
  display: block;
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  object-position: 50% 30%;
  border-radius: 999px 999px 0.75rem 0.75rem;
}
.gb__bunch {
  position: absolute;
  right: -0.4rem;
  bottom: -0.7rem;
  width: 3.2rem;
  height: 3rem;
  pointer-events: none;
}
.gb__bunch i {
  width: 1.7rem;
  right: 0;
  bottom: 0.9rem;
}
.gb__bunch i:nth-child(2) {
  --gb-tone: var(--color-primary-soft);
  width: 1.35rem;
  right: 1.35rem;
  bottom: 0.4rem;
}
.gb__bunch i:nth-child(3) {
  --gb-tone: #fff4f9;
  width: 1.15rem;
  right: 0.35rem;
  bottom: 0;
}
.gb__caption {
  display: block;
  margin-top: 0.5rem;
  font-size: calc(0.85rem * var(--t-caption-size, 1));
}
@keyframes gb-float {
  from {
    opacity: 0;
    translate: 0 2.5rem;
  }
  to {
    opacity: 1;
    translate: 0 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .gb__item {
    animation: none !important;
    opacity: 1;
  }
}
</style>
