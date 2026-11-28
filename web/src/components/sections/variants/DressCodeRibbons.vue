<script setup lang="ts">
import { computed, ref } from 'vue'
import DressAccessory from '@/components/ui/DressAccessory.vue'
import FxText from '@/components/ui/FxText.vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { ENGRAVED_ICONS } from '@/services/engravedIconService'
import type { ResolvedSection } from '@/types/event'

/**
 * Vestimenta en cintas ("cintas"): una tarjeta de papel de barba (`paper-card`) con el título
 * (`titulo`, serif) y el tipo de vestimenta (`subtitulo`, caligrafía), dos columnas DAMAS y
 * CABALLEROS con sus listas (`lista_mujer`, `lista_hombre`; si solo hay una, va sola), el rótulo
 * de los colores (las líneas de `restricciones`, p. ej. «Colores reservados para ella» o «Evitar
 * el rosa y sus tonalidades»; sin ellas, «Colores sugeridos»), una barra fina de la que cuelga
 * un listón con punta en V por cada color (`colores`) que baja escalonado al entrar a la vista
 * (transform y opacity), la nota (`texto`) y el botón (`enlace` + `boton`, «Ver detalles»; sin
 * enlace no aparece). Con `iconos` (`section.icons`), arriba de cada columna su dibujo de línea
 * (el vestido de gala y el traje con moño de `engravedIconService`), decorativo, que entra
 * escalonado igual que los listones. Con `accesorio_*`, bajo la nota el recuadro del accesorio
 * especial (`DressAccessory`). Con "menos movimiento" todo ya está en su lugar. Sirve en
 * cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()
const reduced = useReducedMotion()

const root = ref<HTMLElement | null>(null)
const seen = useInView(root, { threshold: 0.35 })
const hung = computed(() => reduced.value || seen.value)

const title = computed(() => props.section.title ?? 'Código de vestimenta')
const women = computed(() => props.section.women_list ?? [])
const men = computed(() => props.section.men_list ?? [])
const columns = computed(() =>
  [
    { key: 'women', label: 'Damas', list: women.value, drawing: ENGRAVED_ICONS.vestido },
    { key: 'men', label: 'Caballeros', list: men.value, drawing: ENGRAVED_ICONS.traje },
  ].filter((c) => c.list.length),
)
const colors = computed(() => event.value.dress_code.colors.slice(0, 5))
const label = computed(() => {
  const own = (props.section.restrictions ?? []).join(' · ')
  return own || (colors.value.length ? 'Colores sugeridos' : '')
})
const link = computed(() => props.section.link ?? null)
const button = computed(() => props.section.button ?? 'Ver detalles')
</script>

<template>
  <div ref="root" class="dr" :class="{ 'is-hung': hung }">
    <div class="dr__frame">
      <div class="dr__card paper-card">
        <h2 class="dr__title" data-text="title"><FxText :text="title" :effects="section.effects" /></h2>
        <p v-if="section.subtitle" class="dr__kind" data-text="subtitle">{{ section.subtitle }}</p>

        <div v-if="columns.length" class="dr__cols" :class="{ 'is-single': columns.length === 1 }">
          <div v-for="(c, i) in columns" :key="c.key" class="dr__col" :style="{ '--i': i }">
            <!-- eslint-disable-next-line vue/no-v-html -- dibujo constante del código, sin datos del evento -->
            <svg v-if="section.icons" class="dr__icon" viewBox="0 0 48 48" aria-hidden="true" v-html="c.drawing" />
            <p class="dr__role">{{ c.label }}</p>
            <p v-for="(line, i) in c.list" :key="i" class="dr__line" data-text="text">{{ line }}</p>
          </div>
        </div>

        <template v-if="colors.length">
          <p v-if="label" class="dr__label">{{ label }}</p>
          <div class="dr__bar" aria-hidden="true" />
          <ul class="dr__ribbons" aria-label="Colores">
            <li
              v-for="(c, i) in colors"
              :key="i"
              class="dr__ribbon"
              :style="{ '--tone': c, '--i': i }"
            >
              <span class="dr__tape" />
            </li>
          </ul>
        </template>
        <p v-else-if="label" class="dr__label">{{ label }}</p>

        <p v-if="section.text" class="dr__note" data-text="text">{{ section.text }}</p>
        <DressAccessory v-if="section.accessory" :accessory="section.accessory" :shown="hung" />
        <a v-if="link" :href="link" class="dr__button" data-text="button" target="_blank" rel="noopener">
          {{ button }}
        </a>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dr {
  container-type: inline-size;
  max-width: 26rem;
  margin: 0 auto;
  padding-block: 0.4rem;
}
.dr__frame {
  /* la barba recorta la sombra de afuera: va en este envoltorio */
  filter: drop-shadow(0 1px 1px rgb(60 30 40 / 0.14)) drop-shadow(0 12px 18px rgb(60 30 40 / 0.22));
}
.dr__card {
  display: grid;
  justify-items: center;
  gap: 0.8rem;
  padding: 2.4rem 1.4rem 2.2rem;
  overflow: hidden;
  text-align: center;
  color: var(--color-text);
  background: var(--color-paper, var(--color-surface));
}
.dr__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-display));
  font-weight: 500;
  font-size: calc(clamp(2.2rem, 11cqi, 2.9rem) * var(--t-title-size, 1));
  line-height: 1.05;
  color: var(--t-title-color, var(--color-text));
}
.dr__kind {
  margin: -0.3rem 0 0.2rem;
  font-family: var(--t-subtitle-font, var(--font-script));
  font-size: calc(clamp(2rem, 10cqi, 2.6rem) * var(--t-subtitle-size, 1));
  line-height: 1.1;
  color: var(--t-subtitle-color, var(--color-oro, var(--color-primary)));
}
.dr__cols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  width: 100%;
  margin-top: 0.4rem;
}
.dr__cols.is-single {
  grid-template-columns: 1fr;
}
.dr__col {
  padding-inline: 0.7rem;
}
.dr__col + .dr__col {
  border-left: 1px solid color-mix(in srgb, var(--color-text) 35%, transparent);
}
/* El dibujo de la columna (con `iconos`): baja y aparece escalonado, como los listones. */
.dr__icon {
  display: block;
  height: 3.4rem;
  width: auto;
  margin: 0 auto 0.5rem;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.3;
  stroke-linecap: round;
  stroke-linejoin: round;
  color: var(--color-oro, var(--color-primary));
  transform: translateY(-0.6rem) scale(0.92);
  opacity: 0;
}
.is-hung .dr__icon {
  transform: none;
  opacity: 1;
  transition:
    transform calc(0.9s * var(--motion-scale)) cubic-bezier(0.3, 1.25, 0.5, 1)
      calc((0.1s + var(--i) * 0.3s) * var(--motion-scale)),
    opacity calc(0.5s * var(--motion-scale)) ease-out calc((0.1s + var(--i) * 0.3s) * var(--motion-scale));
}
.dr__role,
.dr__label {
  margin: 0 0 0.4rem;
  font-family: var(--font-caps);
  font-weight: 500;
  font-size: 0.66rem;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--color-text);
}
.dr__line {
  margin: 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(0.95rem * var(--t-text-size, 1));
  line-height: 1.45;
  color: var(--t-text-color, var(--color-text));
}
.dr__label {
  margin: 0.8rem 0 0;
}
.dr__bar {
  width: 100%;
  height: 3px;
  margin-top: -0.3rem;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--color-oro, var(--color-primary)) 60%, #fff),
    var(--color-oro, var(--color-primary)),
    color-mix(in srgb, var(--color-oro, var(--color-primary)) 60%, #fff)
  );
}
.dr__ribbons {
  display: flex;
  justify-content: space-evenly;
  width: 100%;
  margin: -0.8rem 0 0;
  padding: 0;
  list-style: none;
}
.dr__ribbon {
  width: 2.3rem;
}
/* El listón: rectángulo con punta en V (recorte estático); baja desde la barra. */
.dr__tape {
  display: block;
  height: 5.6rem;
  background:
    linear-gradient(90deg, rgb(255 255 255 / 0.35), transparent 30%, rgb(0 0 0 / 0.12) 100%),
    var(--tone);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%);
  transform-origin: top center;
  transform: scaleY(0);
  opacity: 0;
  will-change: transform, opacity;
}
.is-hung .dr__tape {
  transform: scaleY(1);
  opacity: 1;
  transition:
    transform calc(1.1s * var(--motion-scale)) cubic-bezier(0.3, 1.25, 0.5, 1)
      calc((0.2s + var(--i) * 0.3s) * var(--motion-scale)),
    opacity calc(0.4s * var(--motion-scale)) ease-out calc((0.2s + var(--i) * 0.3s) * var(--motion-scale));
}
.dr__note {
  margin: 0.3rem 0 0;
  max-width: 19rem;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(0.95rem * var(--t-text-size, 1));
  line-height: 1.6;
  color: var(--t-text-color, var(--color-text));
}
.dr__button {
  padding-bottom: 0.15rem;
  border-bottom: 1px solid currentColor;
  font-family: var(--t-button-font, var(--font-caps));
  font-size: calc(0.7rem * var(--t-button-size, 1));
  letter-spacing: 0.24em;
  text-transform: uppercase;
  text-decoration: none;
  color: var(--t-button-color, var(--color-text));
}

@media (prefers-reduced-motion: reduce) {
  .dr__icon,
  .dr__tape {
    transform: none;
    opacity: 1;
    transition: none;
  }
}
</style>
