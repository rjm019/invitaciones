<script setup lang="ts">
import { computed } from 'vue'
import { useEvent } from '@/composables/useEvent'
import { decorOr } from '@/services/decorService'
import type { ResolvedSection } from '@/types/event'

/**
 * Foto en marco dorado ("marco-oro"): la foto en un arco con doble filete de oro fino (uno
 * pegado a la foto y otro separado, por fuera), un racimo de tres estrellas en volumen en la
 * esquina de abajo (ranuras `estrella` y `estrella_cinco`; sin ellas, `estrella-oro.webp` y
 * `estrella5-oro.webp`; con `ninguna` en las dos, nada) y debajo la leyenda (`texto`) en
 * caligrafía y el `titulo` (iniciales o apodo) en versalitas. Sin foto, el arco queda vacío, como
 * en los otros diseños de foto. Quieto salvo sus efectos: `acercamiento` (la foto se acerca muy
 * despacio dentro del arco) y `destello` (reflejo sobre las estrellas). Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const photo = computed(() => props.section.image ?? event.value.media.portrait)
const alt = computed(
  () =>
    `Foto de ${event.value.celebrant.short_name || event.value.celebrant.full_name || 'la festejada'}`,
)
// El racimo: una de cinco puntas grande y dos chicas.
const cluster = computed(() => {
  const four = decorOr(props.section.decor, 'star', resolveAsset.value('estrella-oro.webp'))
  const five = decorOr(props.section.decor, 'star_five', resolveAsset.value('estrella5-oro.webp'))
  return [
    { id: 'big', src: five ?? four },
    { id: 'mid', src: four ?? five },
    { id: 'small', src: four ?? five },
  ].filter((s): s is { id: string; src: string } => !!s.src)
})
const glint = (src: string) => ({ '--fx-glint-mask': `url(${JSON.stringify(src)})` })
</script>

<template>
  <div class="pg">
    <div class="pg__stage">
      <div class="pg__frame">
        <div class="pg__gilt">
          <div class="pg__window fx-photo">
            <img v-if="photo" :src="photo" :alt="alt" class="pg__photo" loading="lazy" decoding="async" />
          </div>
        </div>
      </div>
      <div v-if="cluster.length" class="pg__stars" aria-hidden="true">
        <span v-for="s in cluster" :key="s.id" class="pg__star" :class="`pg__star--${s.id}`">
          <img :src="s.src" alt="" draggable="false" loading="lazy" decoding="async" />
          <span v-if="section.effects.includes('metal-glint')" class="fx-glint" :style="glint(s.src)" />
        </span>
      </div>
    </div>
    <p v-if="section.text" class="pg__caption" data-text="text">{{ section.text }}</p>
    <h2 v-if="section.title" class="pg__title" data-text="title">{{ section.title }}</h2>
  </div>
</template>

<style scoped>
.pg {
  --pg-gold: var(--color-oro, var(--color-accent));
  --pg-light: var(--color-oro-claro, var(--color-accent-soft, #ead7a4));
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 0.6rem;
  max-width: 26rem;
  margin: 0 auto;
  padding-block: 0.4rem;
  text-align: center;
  color: var(--color-text);
}
.pg__stage {
  position: relative;
  width: min(86cqi, 20rem);
  margin-bottom: 1.6rem;
}
/* El filete de afuera, separado del marco. */
.pg__frame {
  padding: 0.6rem;
  border: 1px solid color-mix(in srgb, var(--pg-light) 75%, transparent);
  border-radius: 50cqi 50cqi 0.3rem 0.3rem;
}
/* El marco: una moldura fina de oro con su luz. */
.pg__gilt {
  padding: 3px;
  border-radius: 50cqi 50cqi 0.15rem 0.15rem;
  background: linear-gradient(
    150deg,
    var(--pg-light),
    var(--pg-gold) 30%,
    var(--pg-light) 52%,
    var(--pg-gold) 74%,
    var(--pg-light)
  );
  box-shadow: 0 20px 30px -14px rgb(20 0 4 / 0.6);
}
.pg__window {
  aspect-ratio: 3 / 4;
  overflow: hidden;
  border-radius: 50cqi 50cqi 0 0;
  background: radial-gradient(
    90% 70% at 50% 30%,
    var(--color-night, var(--color-primary)),
    color-mix(in srgb, var(--color-night, var(--color-primary)) 55%, #000)
  );
}
.pg__photo {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 28%;
}
.pg__stars {
  position: absolute;
  right: -4%;
  bottom: -1.6rem;
  width: 40%;
  aspect-ratio: 1 / 0.9;
  pointer-events: none;
}
.pg__star {
  position: absolute;
  display: block;
}
.pg__star img {
  display: block;
  width: 100%;
  height: auto;
  filter: drop-shadow(0 6px 6px rgb(20 0 4 / 0.5));
}
.pg__star--big {
  right: 4%;
  bottom: 0;
  width: 66%;
  rotate: 12deg;
}
.pg__star--mid {
  left: 4%;
  bottom: 4%;
  width: 38%;
  rotate: -14deg;
}
.pg__star--small {
  top: 2%;
  right: 6%;
  width: 27%;
  rotate: 8deg;
}
.pg__caption {
  margin: 0;
  max-width: 20rem;
  font-family: var(--t-text-font, var(--font-script));
  font-size: calc(clamp(2rem, 10cqi, 2.6rem) * var(--t-text-size, 1));
  line-height: 1.2;
  text-wrap: balance;
  color: var(--t-text-color, var(--color-primary));
}
.pg__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.78rem * var(--t-title-size, 1));
  letter-spacing: 0.34em;
  text-indent: 0.34em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-text));
}
</style>
