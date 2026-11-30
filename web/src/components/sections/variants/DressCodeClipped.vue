<script setup lang="ts">
import { computed, ref } from 'vue'
import DressAccessory from '@/components/ui/DressAccessory.vue'
import FxText from '@/components/ui/FxText.vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { vReveal } from '@/directives/reveal'
import { decorOr } from '@/services/decorService'
import { ENGRAVED_ICONS } from '@/services/engravedIconService'
import type { ResolvedSection } from '@/types/event'

/**
 * Vestimenta con nota prendida ("nota-clip"): una polaroid de papel, apenas girada
 * (× `--tilt-scale`), con la foto de la sección (la primera de `referencias`) o, sin ella, una joya
 * sobre terciopelo (ranura `joya`, `imagen_joya`; sin ella, `tiara-oro.webp`); encimada por
 * arriba, una nota de papel prendida con un clip dorado (ranura `clip`, `imagen_clip`; sin ella,
 * `clip.svg`) con el título (`titulo`), el tipo (`subtitulo`) y el `texto`. Debajo, directo sobre
 * la página: las columnas Damas y Caballeros (`lista_mujer`, `lista_hombre`; con `iconos`, su
 * dibujo de línea), el accesorio especial (`DressAccessory`), las `restricciones` (sin ellas,
 * «Colores sugeridos»), los `colores` como botones de satén y el enlace (`enlace` + `boton`).
 * La nota nunca tapa la imagen: solo se encima en el marco y el margen de arriba de la polaroid.
 * Quieto salvo sus efectos: `corona_desciende` (la joya baja y se asienta) y `destello` (reflejo
 * sobre ella). Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const reduced = useReducedMotion()

const root = ref<HTMLElement | null>(null)
const seen = useInView(root, { threshold: 0.2 })
const shown = computed(() => reduced.value || seen.value)

const title = computed(() => props.section.title ?? 'Código de vestimenta')
const photo = computed(() => resolveAsset.value(props.section.references?.[0]?.photo))
const photoAlt = computed(() => props.section.references?.[0]?.caption || 'Ejemplo de vestimenta')
const has = (effect: string) => props.section.effects.includes(effect)
const jewel = computed(() =>
  decorOr(props.section.decor, 'jewel', resolveAsset.value('tiara-oro.webp')),
)
const glint = (src: string) => ({ '--fx-glint-mask': `url(${JSON.stringify(src)})` })
const clip = computed(() => decorOr(props.section.decor, 'clip', resolveAsset.value('clip.svg')))
const columns = computed(() =>
  [
    { key: 'women', label: 'Damas', list: props.section.women_list ?? [], drawing: ENGRAVED_ICONS.vestido },
    { key: 'men', label: 'Caballeros', list: props.section.men_list ?? [], drawing: ENGRAVED_ICONS.traje },
  ].filter((c) => c.list.length),
)
const restrictions = computed(() => props.section.restrictions ?? [])
const colors = computed(() => event.value.dress_code.colors.slice(0, 5))
const link = computed(() => props.section.link ?? null)
const button = computed(() => props.section.button ?? 'Ver detalles')
</script>

<template>
  <div ref="root" class="dcl">
    <div class="dcl__stage" :class="{ 'has-photo': !!(photo || jewel) }">
      <div class="dcl__note">
        <img v-if="clip" :src="clip" alt="" class="dcl__clip" draggable="false" loading="lazy" />
        <h2 class="dcl__title" data-text="title"><FxText :text="title" :effects="section.effects" /></h2>
        <p v-if="section.subtitle" class="dcl__kind" data-text="subtitle">{{ section.subtitle }}</p>
        <p v-if="section.text" class="dcl__text" data-text="text">{{ section.text }}</p>
      </div>
      <figure v-if="photo || jewel" class="dcl__polaroid">
        <div class="dcl__window" :class="{ 'dcl__window--velvet': !photo }">
          <img v-if="photo" :src="photo" :alt="photoAlt" class="dcl__photo fx-photo" loading="lazy" decoding="async" />
          <!-- Lo que se mueve es el envoltorio; la sombra va en la foto, que está quieta. -->
          <div v-else v-reveal="has('crown-drop')" class="dcl__jewel" data-fx-crown aria-hidden="true">
            <img :src="jewel!" alt="" draggable="false" loading="lazy" decoding="async" />
            <span v-if="has('metal-glint')" class="fx-glint" :style="glint(jewel!)" />
          </div>
        </div>
      </figure>
    </div>

    <div v-if="columns.length" class="dcl__cols" :class="{ 'is-single': columns.length === 1 }">
      <div v-for="c in columns" :key="c.key" class="dcl__col">
        <!-- eslint-disable-next-line vue/no-v-html -- dibujo constante del código, sin datos del evento -->
        <svg v-if="section.icons" class="dcl__icon" viewBox="0 0 48 48" aria-hidden="true" v-html="c.drawing" />
        <p class="dcl__role">{{ c.label }}</p>
        <p v-for="(line, i) in c.list" :key="i" class="dcl__line" data-text="text">{{ line }}</p>
      </div>
    </div>

    <DressAccessory v-if="section.accessory" :accessory="section.accessory" :shown="shown" />

    <div v-if="restrictions.length || colors.length" class="dcl__palette">
      <template v-if="restrictions.length">
        <p v-for="(line, i) in restrictions" :key="i" class="dcl__label" data-text="text">{{ line }}</p>
      </template>
      <p v-else class="dcl__label">Colores sugeridos</p>
      <ul v-if="colors.length" class="dcl__colors" aria-label="Colores">
        <li v-for="(c, i) in colors" :key="i" class="dcl__color" :style="{ '--tone': c }" />
      </ul>
    </div>

    <a v-if="link" :href="link" class="dcl__button inv-btn" data-text="button" target="_blank" rel="noopener">
      {{ button }}
    </a>
  </div>
</template>

<style scoped>
.dcl {
  --dcl-gold: var(--color-oro-claro, var(--color-oro, var(--color-accent)));
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 1.5rem;
  max-width: 26rem;
  margin: 0 auto;
  padding-block: 2.2rem 0.4rem;
  text-align: center;
  color: var(--color-text);
}
.dcl__stage {
  display: grid;
  justify-items: center;
  width: 100%;
  padding-bottom: 0.8rem;
}
/* La nota: papel con su fibra, encima de la polaroid. */
.dcl__note {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 0.35rem;
  width: min(88cqi, 19rem);
  padding: 1.7rem 1.3rem 1.5rem;
  color: var(--color-text);
  background:
    url('@/themes/_shared/assets/papel-algodon.webp') center / 14rem,
    var(--color-paper, var(--color-surface));
  background-blend-mode: soft-light;
  box-shadow:
    0 1px 2px rgb(20 0 4 / 0.25),
    0 14px 22px -8px rgb(20 0 4 / 0.55);
  transform: rotate(calc(2.2deg * var(--tilt-scale, 1)));
}
.dcl__stage.has-photo .dcl__note {
  margin-right: 5cqi;
}
.dcl__clip {
  position: absolute;
  top: -1.7rem;
  left: 1.2rem;
  width: 1.55rem;
  height: auto;
  transform: rotate(calc(-11deg * var(--tilt-scale, 1)));
  filter: drop-shadow(1px 2px 2px rgb(20 0 4 / 0.35));
}
.dcl__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.1rem, 11cqi, 2.8rem) * var(--t-title-size, 1));
  line-height: 1.12;
  text-wrap: balance;
  color: var(--t-title-color, var(--color-primary));
}
.dcl__kind {
  margin: 0;
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.76rem * var(--t-subtitle-size, 1));
  line-height: 1.7;
  letter-spacing: 0.3em;
  text-indent: 0.3em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--color-text));
}
.dcl__text {
  margin: 0.2rem 0 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-weight: 500;
  font-size: calc(0.98rem * var(--t-text-size, 1));
  line-height: 1.5;
  text-wrap: pretty;
  color: var(--t-text-color, var(--color-text));
}
/* La polaroid: marco ancho abajo; la nota se encima solo en su orilla de arriba. */
.dcl__polaroid {
  position: relative;
  z-index: 1;
  width: min(74cqi, 16.5rem);
  margin: -1.6rem 0 0;
  padding: 0.65rem 0.65rem 2.6rem;
  background:
    url('@/themes/_shared/assets/papel-algodon.webp') center / 14rem,
    var(--color-paper, var(--color-surface));
  background-blend-mode: soft-light;
  box-shadow:
    0 2px 3px rgb(20 0 4 / 0.3),
    0 22px 30px -12px rgb(20 0 4 / 0.65);
  transform: translateX(4cqi) rotate(calc(-5deg * var(--tilt-scale, 1)));
}
.dcl__window {
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  place-items: center;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: radial-gradient(
    75% 62% at 50% 54%,
    var(--color-night, var(--color-borgona, var(--color-primary))),
    color-mix(in srgb, var(--color-night, var(--color-borgona, var(--color-primary))) 35%, #000)
  );
}
.dcl__photo {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: cover;
}
/* El terciopelo: pliegues suaves de luz y sombra, con la fibra encima. Quieto. */
.dcl__window--velvet {
  --_velvet: var(--color-night, var(--color-borgona, var(--color-primary)));
  background:
    url('@/themes/_shared/assets/papel-algodon.webp') center / 9rem,
    radial-gradient(58% 24% at 50% 70%, rgb(0 0 0 / 0.5), transparent 72%),
    linear-gradient(
      112deg,
      transparent 6%,
      rgb(255 255 255 / 0.1) 20%,
      rgb(0 0 0 / 0.28) 34%,
      transparent 46%,
      rgb(255 255 255 / 0.08) 63%,
      rgb(0 0 0 / 0.3) 79%,
      rgb(255 255 255 / 0.06) 92%
    ),
    radial-gradient(
      75% 62% at 50% 46%,
      color-mix(in srgb, var(--_velvet) 82%, #d4364f),
      color-mix(in srgb, var(--_velvet) 32%, #000)
    );
  background-blend-mode: soft-light, normal, normal, normal;
}
.dcl__jewel {
  position: relative;
  width: 88%;
}
.dcl__jewel img {
  display: block;
  width: 100%;
  height: auto;
  filter: drop-shadow(0 2px 2px rgb(0 0 0 / 0.5)) drop-shadow(0 16px 12px rgb(0 0 0 / 0.55));
}
.dcl__cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  width: 100%;
}
.dcl__cols.is-single {
  grid-template-columns: minmax(0, 1fr);
}
.dcl__col {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  align-content: start;
  gap: 0.25rem;
  padding-inline: 0.7rem;
}
.dcl__col + .dcl__col {
  border-left: 1px solid color-mix(in srgb, var(--dcl-gold) 55%, transparent);
}
.dcl__icon {
  width: auto;
  height: 3.4rem;
  margin-bottom: 0.3rem;
  overflow: visible;
  fill: none;
  stroke: var(--dcl-gold);
  stroke-width: 1.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.dcl__role {
  margin: 0 0 0.2rem;
  font-family: var(--font-caps);
  font-weight: 600;
  font-size: 0.7rem;
  letter-spacing: 0.28em;
  text-indent: 0.28em;
  text-transform: uppercase;
  color: var(--dcl-gold);
}
.dcl__line {
  margin: 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(1.04rem * var(--t-text-size, 1));
  line-height: 1.4;
  color: var(--t-text-color, var(--color-text));
}
.dcl__palette {
  display: grid;
  justify-items: center;
  gap: 0.3rem;
  width: 100%;
}
.dcl__label {
  margin: 0;
  max-width: 19rem;
  font-family: var(--t-text-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.74rem * var(--t-text-size, 1));
  line-height: 1.8;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  text-wrap: balance;
  color: var(--t-text-color, var(--color-text));
}
.dcl__colors {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.9rem;
  margin: 0.7rem 0 0;
  padding: 0;
  list-style: none;
}
/* Cada color, un botón de satén con su aro de oro. */
.dcl__color {
  width: 2.7rem;
  height: 2.7rem;
  border-radius: 50%;
  background:
    radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.55), transparent 34%),
    linear-gradient(
      140deg,
      rgb(255 255 255 / 0.14),
      transparent 38%,
      rgb(255 255 255 / 0.16) 56%,
      rgb(0 0 0 / 0.34)
    ),
    var(--tone);
  box-shadow:
    0 0 0 2px color-mix(in srgb, var(--tone) 40%, transparent),
    0 0 0 3px var(--dcl-gold),
    0 6px 10px rgb(20 0 4 / 0.45);
}
.dcl__button {
  padding: 0.7rem 1.4rem;
  border: var(--btn-border, 1px solid currentColor);
  border-radius: var(--btn-radius, 2px);
  background: var(--btn-bg, transparent);
  font-family: var(--font-button, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.7rem * var(--t-button-size, 1));
  letter-spacing: var(--btn-tracking, 0.18em);
  text-transform: var(--btn-case, uppercase);
  text-decoration: var(--btn-decoration, none);
  color: var(--t-button-color, var(--btn-color, var(--color-text)));
  box-shadow: var(--btn-shadow, none);
  clip-path: var(--btn-clip, none);
}
</style>
