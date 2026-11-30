<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import CanvasLayer from '@/components/ui/CanvasLayer.vue'
import FabricAmbience from '@/components/ui/FabricAmbience.vue'
import SectionAmbience from '@/components/ui/SectionAmbience.vue'
import '@/effects/frames.css'
import starUrl from '@/themes/_shared/assets/estrella.svg?url'
import peoniasUrl from '@/themes/_shared/assets/peonias-marco.svg?url'
import { useEvent } from '@/composables/useEvent'
import { useIdleMount } from '@/composables/useIdleMount'
import { useInView } from '@/composables/useInView'
import { provideSectionState } from '@/composables/useSectionState'
import { useSectionCanvas } from '@/composables/useSectionCanvas'
import { vReveal } from '@/directives/reveal'
import { backgroundVars } from '@/services/backgroundService'
import { freeElements, hasCanvas } from '@/services/canvasService'
import { decorOr } from '@/services/decorService'
import { FABRIC_EFFECTS, motionTime, seededRandom, sparkles, starShower } from '@/services/effectsService'
import { TEXT_EFFECTS } from '@/services/textEffectService'
import { sectionStyleVars } from '@/services/themeService'
import type { ResolvedSection } from '@/types/event'

/**
 * Envoltura de toda sección: es el ÚNICO lugar que pinta fondo, overlay y efectos.
 * Las secciones solo se ocupan de su contenido. Cada sección es un panel (fondo propio,
 * esquinas, sombra y línea fina del tema); la portada va sin panel, sobre el papel.
 * Difuminada (efecto "blend") no es panel: llega a las orillas, sin espacio con sus
 * vecinas, y si tiene fondo es una franja cuyas orillas se funden con lo que sigue.
 * También declara los colores propios de la sección y el estilo de cada texto (letra,
 * color y tamaño) como variables: las secciones solo leen tokens, así que les llegan solos.
 */
const props = defineProps<{ section: ResolvedSection }>()
// El renderer le pone a la raíz su lugar en la cuadrícula de escritorio (class).
const { resolveAsset } = useEvent()

const blend = computed(() => props.section.effects.includes('blend'))
const style = computed(() => ({
  ...backgroundVars(props.section.background, resolveAsset.value),
  ...sectionStyleVars(props.section),
  // Cada franja corta su orilla en otro punto del dibujo: dos seguidas no se ven iguales.
  ...(blend.value
    ? { '--blend-shift': `${Math.round(seededRandom(props.section.id)() * 700)}px` }
    : {}),
}))
// Fondo de un color de la paleta ("paper", "frame"…): el tema puede pintar distinto esa franja.
const bgToken = computed(() => {
  const color = props.section.background?.color?.trim().toLowerCase()
  return color && /^[a-z][a-z0-9-]*$/.test(color) ? color : null
})
const recolored = computed(() => Object.keys(props.section.colors ?? {}).length > 0)
const hasImage = computed(() => '--section-bg-image' in style.value)
// Capas de imagen: una franja por foto, del mismo alto, cada una con su foto quieta.
const layers = computed(() =>
  (props.section.layers ?? []).flatMap((file) => {
    const url = resolveAsset.value(file)
    return url ? [url] : []
  }),
)
const hasColor = computed(() => '--section-bg-color' in style.value)
const hasOverlay = computed(() => '--section-overlay' in style.value)

// destellos: estrellitas doradas que titilan detrás del contenido (siempre las mismas por sección).
const stars = computed(() =>
  props.section.effects.includes('sparkle') ? sparkles(props.section.id) : [],
)
// Reflectores, luces de ciudad, horizonte, escarcha, bola disco, íconos de la ciudad y taxis: detrás del contenido.
const FABRIC: readonly string[] = FABRIC_EFFECTS
const AMBIENCE = [
  'searchlights',
  'city-lights',
  'skyline',
  'glitter',
  'disco-ball',
  'disco-lights',
  'city-icons',
  'taxi',
  'icon-strip',
]
const ambience = computed(() => props.section.effects.some((e) => AMBIENCE.includes(e)))
// Efectos de tela y encaje (FabricAmbience): su entrada (hilos que caen, encaje que se dibuja,
// luz que se enciende) arranca cuando la sección se ve por primera vez.
const fabric = computed(() => props.section.effects.some((e) => FABRIC.includes(e)))
// cascada: los elementos de la sección entran uno tras otro; necesita saber cuándo se ve.
const REVEALS = [
  'reveal',
  'reveal-zoom',
  'reveal-slide',
  'reveal-tilt',
  'cascade',
  'stitch-in',
  'ink',
  'paper-in',
  ...TEXT_EFFECTS,
]
// Estos solo necesitan saber cuándo se ve la sección: el bloque no se desvanece por ellos.
const REVEALS_QUIET = ['cascade', 'stitch-in', 'ink', ...TEXT_EFFECTS]
const reveals = computed(() => props.section.effects.some((e) => REVEALS.includes(e)))

// Lejos de la pantalla, sus animaciones se pausan y su ambiente no se pinta: con muchas
// secciones con luces, escarcha o la ciudad, el celular no se satura (ver effects.css).
const root = ref<HTMLElement | null>(null)
const near = useInView(root, { once: false, rootMargin: '60% 0px', threshold: 0 })
provideSectionState({ near })
// El ambiente de tela es pesado: no se monta hasta que la sección se acerca por primera vez
// y luego se queda montado (la pausa de .is-idle ya lo congela cuando está lejos).
const nearOnce = ref(false)
watch(near, (v) => { if (v) nearOnce.value = true }, { immediate: true })
// Además de al acercarse, se monta por turnos en ratos libres: al llegar, ya está armado.
const idleTurn = useIdleMount(() => fabric.value)
const entered = useInView(root, { once: true, threshold: 0.25 })
// Estallido de estrellas al llegar (star-burst); la portada lanza el suyo al abrir el sobre.
const burst = computed(() =>
  props.section.effects.includes('star-burst') && props.section.type !== 'hero-envelope'
    ? starShower(props.section.id)
    : [],
)
const burstStar = computed(() => decorOr(props.section.decor, 'star', starUrl) ?? starUrl)
const burstFive = computed(
  () => decorOr(props.section.decor, 'star_five', burstStar.value) ?? burstStar.value,
)

// Lienzo: lo que se acomodó a mano. Los elementos que ya existen los mueve el composable; los
// libres los pinta CanvasLayer. Con lienzo, la sección recorta en su orilla.
const canvas = computed(() => props.section.canvas)
const canvasFree = computed(() => freeElements(canvas.value))
useSectionCanvas(root, canvas)

const classes = computed(() => [
  'section',
  `section--${props.section.type}`,
  props.section.variant && `section--${props.section.type}--${props.section.variant}`,
  ...props.section.effects.map((e) => `fx-${e}`),
  {
    'section--panel': props.section.panel && !blend.value,
    // Sin panel por diseño del tema (la portada): su contenido es lo que se ve.
    'section--bare': !props.section.panel,
    'section--blend': blend.value,
    [`section--edge-${props.section.edge}`]: blend.value && !!props.section.edge,
    [`section--bg-${bgToken.value}`]: !!bgToken.value,
    'section--screen': props.section.height === 'screen',
    'section--has-bg': hasImage.value || hasColor.value,
    'section--sticky-bg': hasImage.value && props.section.background?.attachment === 'sticky',
    'section--has-layers': layers.value.length > 0,
    'section--canvas': hasCanvas(canvas.value),
    'section--ornamented': !!ornamentUrl.value,
    // Con colores propios, los tokens que se calculan desde otros (degradados, sombras) se
    // vuelven a calcular aquí (ver tokens.css).
    'section--recolored': recolored.value,
    'is-idle': !near.value,
  },
])
const frameUrl = computed(() => {
  const f = props.section.frame
  if (!f) return null
  return f === 'peonias' ? peoniasUrl : f
})
// Tira de adorno sobre la división de arriba (imagen repetida a lo ancho, montada sobre ella).
const ornamentUrl = computed(() => props.section.top_ornament || null)
const ornamentStyle = computed(() =>
  ornamentUrl.value ? { '--ornament-src': `url("${ornamentUrl.value.replace(/"/g, '%22')}")` } : {},
)
const frameStyle = computed(() => (frameUrl.value ? { '--frame-src': `url("${frameUrl.value}")` } : {}))
</script>

<template>
  <section
    :id="section.id"
    ref="root"
    :data-section-key="section.key"
    :data-silhouette="section.silhouette"
    :data-fillet="section.fillet"
    :data-card="section.card"
    :data-pattern="section.pattern"
    :data-framed="frameUrl ? '' : undefined"
    :data-thread-pin="section.thread === 'pin' ? '' : undefined"
    :data-thread-front="section.thread === 'front' ? '' : undefined"
    :class="classes"
    :style="style"
  >
    <!--
      Difuminada con fondo (una franja): el color y la imagen van en su hoja, con las orillas
      cortadas (degradado, ciudad u hoja rasgada); junto al corte, la fibra y la sombra.
    -->
    <div v-if="blend && (hasColor || hasImage)" class="section__sheet" aria-hidden="true">
      <div v-if="hasColor" class="section__fill" />
      <div v-if="hasImage" class="section__bg" />
      <div v-if="hasOverlay" class="section__overlay" />
      <span class="section__edge section__edge--top" />
      <span class="section__edge section__edge--bottom" />
    </div>
    <template v-else>
      <div v-if="hasImage" class="section__bg" aria-hidden="true" />
      <div v-if="hasOverlay" class="section__overlay" aria-hidden="true" />
    </template>
    <!-- Fuera de las capas con máscara (hoja, fondo, sombra): la orilla difuminada no la recorta. -->
    <div
      v-if="ornamentUrl"
      class="section__ornament"
      :class="{ 'is-in': entered }"
      :style="ornamentStyle"
      aria-hidden="true"
    />
    <div v-if="frameUrl" class="section__frame frame-layer" :style="frameStyle" aria-hidden="true" />
    <!-- cambio de color: tonos del tema que aparecen y se van sobre el fondo -->
    <div v-if="section.effects.includes('color-shift')" class="section__tint" aria-hidden="true">
      <span class="section__tint-layer" />
      <span class="section__tint-layer" />
    </div>
    <div v-if="stars.length" class="section__sparkles" aria-hidden="true">
      <span
        v-for="(star, i) in stars"
        :key="i"
        class="fx-sparkle-star"
        :style="{
          top: `${star.top}%`,
          left: `${star.left}%`,
          width: `${star.size}rem`,
          animationDelay: motionTime(star.delay),
          animationDuration: motionTime(star.duration),
        }"
      />
    </div>
    <!--
      Capas: cada foto en su franja (recortada) con la foto fija a la pantalla. Fuera de
      .section__content, que es contenedor y no dejaría que la foto se quede quieta.
    -->
    <div v-if="layers.length" class="section__layers" aria-hidden="true">
      <div
        v-for="(url, i) in layers"
        :key="i"
        class="section__layer"
        :style="{ top: `${(i * 100) / layers.length}%`, height: `${100 / layers.length}%` }"
      >
        <div class="section__layer-photo" :style="{ backgroundImage: `url(&quot;${url}&quot;)` }" />
      </div>
    </div>
    <SectionAmbience v-if="ambience" :section="section" />
    <FabricAmbience v-if="fabric && (nearOnce || idleTurn)" :section="section" :entered="entered" />
    <div
      v-reveal="reveals"
      class="section__content"
      :class="{ 'is-cascade-only': !section.effects.some((e) => REVEALS.includes(e) && !REVEALS_QUIET.includes(e)) }"
    >
      <slot />
      <CanvasLayer v-if="canvasFree.length" :elements="canvasFree" />
    </div>
    <div v-if="burst.length && entered" class="ambience fx-burst" aria-hidden="true">
      <img
        v-for="(s, i) in burst"
        :key="i"
        :src="s.five ? burstFive : burstStar"
        alt=""
        class="fx-burst__star"
        draggable="false"
        :style="{
          left: `${50 + s.x}%`,
          width: `${s.size}rem`,
          '--fx-dx': `${s.dx}cqi`,
          '--fx-dy': `${s.dy}cqi`,
          '--fx-turn': `${s.turn}deg`,
          animationDelay: motionTime(s.delay),
          animationDuration: motionTime(s.duration),
        }"
      />
    </div>
    <!-- luz rasante: una luz baja que cruza despacio y hace notar el relieve (effects/paper.css) -->
    <div v-if="section.effects.includes('raking-light')" class="section__raking" aria-hidden="true" />
    <!-- reflejo plateado: encima del contenido, solo aclara lo claro (letras y filos) -->
    <div v-if="section.effects.includes('sheen')" class="section__sheen" aria-hidden="true" />
  </section>
</template>

<style scoped>
.section {
  position: relative;
  display: grid;
  align-content: center;
  /* Con colores propios (o en una franja de papel) la letra toma los de la sección, no
     los que trae heredados de la página. */
  color: var(--color-text);
  padding: var(--section-padding-block, var(--space-4))
    var(--section-padding-inline, var(--space-2));
  /* background (no background-color): el color de un panel también puede ser un degradado */
  background: var(--section-bg-color, transparent);
}
/* Sin panel (portada): su contenido es lo que se ve; el espacio lo pone la página. */
.section--bare {
  padding-block: 0;
}
/* Pantalla completa: la sección mide el alto de la pantalla y su contenido queda al centro. */
.section--screen {
  min-height: 100svh;
  align-content: center;
}
/*
 * Adorno sobre la división de arriba: la mitad queda encima de la sección anterior. Sin
 * recibir toques; entra suave una vez (opacity y translateY).
 */
.section__ornament {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 4;
  height: var(--ornament-h, clamp(4.6rem, 24vw, 8rem));
  background: var(--ornament-src) center / auto 100% repeat-x;
  pointer-events: none;
  opacity: 0;
  transform: translateY(calc(-50% + 0.8rem));
  transition:
    opacity calc(0.9s * var(--motion-scale)) ease,
    transform calc(0.9s * var(--motion-scale)) ease;
}
.section__ornament.is-in {
  opacity: 1;
  transform: translateY(-50%);
}
/* Con adorno, la sección no recorta su orilla (si no, perdería la mitad que sube). */
.section--ornamented:is(.section--panel, .section--canvas, .section--has-bg) {
  overflow: visible;
}
/* En una franja, el fondo lo recorta su hoja: una foto con acercamiento no se sale. */
.section--ornamented .section__sheet {
  overflow: hidden;
}
@media (prefers-reduced-motion: reduce) {
  .section__ornament {
    transition: none;
    opacity: 1;
    transform: translateY(-50%);
  }
}
/* Con lienzo, nada se sale de la sección: se recorta en su orilla. */
.section--canvas {
  overflow: clip;
}
.section--panel {
  border-radius: var(--panel-radius);
  box-shadow: var(--panel-shadow);
  overflow: clip;
}
/*
 * Con horizonte, la ciudad ocupa el pie del panel: el contenido termina antes. (En la
 * portada no: ahí la ciudad va al pie de la pantalla, detrás del sobre y del botón.)
 */
:is(.section--panel, .section--blend:not(.section--bare)).fx-skyline {
  padding-bottom: calc(var(--section-padding-block, var(--space-4)) + 4.5rem);
}
/*
 * difuminar (blend): no es tarjeta. Se come el espacio entre secciones (llega a las
 * orillas de la pantalla y toca a sus vecinas) y su contenido queda donde estaba. Con fondo
 * es una franja: sus orillas de arriba y abajo se funden con lo que sigue, en degradado o
 * con la forma que ponga el tema (--blend-top y --blend-bottom; en Nueva York, el
 * horizonte). El tamaño de esa orilla es --blend-edge.
 */
.section--blend {
  --blend-edge: clamp(2.75rem, 13vw, 4.75rem);
  margin: calc(-0.5 * var(--section-gap)) calc(-1 * var(--section-gap));
  padding-inline: calc(var(--section-padding-inline, var(--space-2)) + var(--section-gap));
  background: none;
}
.section--blend.section--has-bg:not(.section--bare) {
  padding-block: calc(var(--section-padding-block, var(--space-4)) + 0.7 * var(--blend-edge));
}
.section__fill {
  position: absolute;
  inset: 0;
  background: var(--section-bg-color);
}
.section__sheet {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.section--blend :is(.section__fill, .section__bg, .section__overlay),
.section--blend > .section__tint {
  -webkit-mask:
    var(--blend-top, linear-gradient(transparent, #000)) var(--blend-shift, 0px) top /
      var(--blend-top-size, 100%) var(--blend-edge) repeat-x,
    linear-gradient(#000 0 0) center / 100% calc(100% - 2 * var(--blend-edge) + 2px) no-repeat,
    var(--blend-bottom, linear-gradient(#000, transparent)) var(--blend-shift, 0px) bottom /
      var(--blend-bottom-size, 100%) var(--blend-edge) repeat-x;
  mask:
    var(--blend-top, linear-gradient(transparent, #000)) var(--blend-shift, 0px) top /
      var(--blend-top-size, 100%) var(--blend-edge) repeat-x,
    linear-gradient(#000 0 0) center / 100% calc(100% - 2 * var(--blend-edge) + 2px) no-repeat,
    var(--blend-bottom, linear-gradient(#000, transparent)) var(--blend-shift, 0px) bottom /
      var(--blend-bottom-size, 100%) var(--blend-edge) repeat-x;
}
/*
 * La forma de las orillas (division entre secciones): la elige la sección (`orilla`), la
 * página o el tema (ver withEdges); sin ninguna, un degradado. Cada una pone su dibujo en
 * --blend-top/--blend-bottom y su alto en --blend-edge:
 * - hoja: la franja asoma por una rasgadura de la hoja de al lado (con su fibra,
 *   --blend-rim, y su sombra, --blend-shade: las tres máscaras usan el mismo corrimiento).
 * - ciudad: los edificios de Manhattan suben (arriba) o recortan la franja (abajo).
 * - ola y feston: una onda suave o medias lunas.
 * - holan: un holán fruncido con su pespunte (renglón de huecos).
 * - recta: sin forma ni degradado.
 */
.section--edge-torn {
  --blend-edge: clamp(2.6rem, 12vw, 4rem);
  --blend-top: url('../../effects/assets/hoja-arriba.svg');
  --blend-top-size: auto;
  --blend-bottom: url('../../effects/assets/hoja-abajo.svg');
  --blend-bottom-size: auto;
}
.section--edge-city {
  --blend-edge: clamp(4.25rem, 22vw, 7.5rem);
  --blend-top: url('../../effects/assets/borde-arriba.svg');
  --blend-top-size: auto;
  --blend-bottom: url('../../effects/assets/borde-abajo.svg');
  --blend-bottom-size: auto;
}
.section--edge-wave {
  --blend-edge: clamp(1.8rem, 8vw, 2.8rem);
  --blend-top: url('../../effects/assets/ola-arriba.svg');
  --blend-top-size: auto;
  --blend-bottom: url('../../effects/assets/ola-abajo.svg');
  --blend-bottom-size: auto;
}
.section--edge-scallop {
  --blend-edge: clamp(1.1rem, 5vw, 1.6rem);
  --blend-top: url('../../effects/assets/feston-arriba.svg');
  --blend-top-size: auto;
  --blend-bottom: url('../../effects/assets/feston-abajo.svg');
  --blend-bottom-size: auto;
}
.section--edge-lace {
  --blend-edge: clamp(2.2rem, 10vw, 3.2rem);
  --blend-top: url('../../effects/assets/encaje-arriba.svg');
  --blend-top-size: auto;
  --blend-bottom: url('../../effects/assets/encaje-abajo.svg');
  --blend-bottom-size: auto;
}
.section--edge-picado {
  --blend-edge: clamp(2.2rem, 10vw, 3.2rem);
  --blend-top: url('../../effects/assets/picado-arriba.svg');
  --blend-top-size: auto;
  --blend-bottom: url('../../effects/assets/picado-abajo.svg');
  --blend-bottom-size: auto;
}
.section--edge-ruffle {
  --blend-edge: clamp(2.4rem, 11vw, 3.4rem);
  --blend-top: url('../../effects/assets/holan-arriba.svg');
  --blend-top-size: auto;
  --blend-bottom: url('../../effects/assets/holan-abajo.svg');
  --blend-bottom-size: auto;
}
.section--edge-straight {
  --blend-edge: 0px;
  --blend-top: linear-gradient(#000 0 0);
  --blend-bottom: linear-gradient(#000 0 0);
}
/* El papel lleva grano y una luz suave al centro: no se ve plano. */
.section--bg-paper .section__fill {
  background:
    url('../../themes/_shared/assets/grano.svg') 0 0 / 240px,
    radial-gradient(
      120% 85% at 50% 42%,
      color-mix(in srgb, var(--color-paper) 70%, #fff) 0%,
      transparent 72%
    ),
    var(--section-bg-color);
}
.section__edge {
  display: none;
  position: absolute;
  left: 0;
  right: 0;
  height: var(--blend-edge);
}
.section__edge--top {
  top: 0;
}
.section__edge--bottom {
  bottom: 0;
}
.section--edge-torn .section__edge {
  display: block;
}
.section__edge::before,
.section__edge::after {
  content: '';
  position: absolute;
  inset: 0;
}
.section__edge::before {
  background: var(--blend-rim, rgb(0 0 0 / 0.14));
}
.section__edge::after {
  background: var(--blend-shade, rgb(0 0 0 / 0.2));
}
.section__edge--top::before {
  -webkit-mask: url('../../effects/assets/hoja-fibra-arriba.svg') var(--blend-shift, 0px) 0 / auto
    100% repeat-x;
  mask: url('../../effects/assets/hoja-fibra-arriba.svg') var(--blend-shift, 0px) 0 / auto 100%
    repeat-x;
}
.section__edge--top::after {
  -webkit-mask: url('../../effects/assets/hoja-sombra-arriba.svg') var(--blend-shift, 0px) 0 / auto
    100% repeat-x;
  mask: url('../../effects/assets/hoja-sombra-arriba.svg') var(--blend-shift, 0px) 0 / auto 100%
    repeat-x;
}
.section__edge--bottom::before {
  -webkit-mask: url('../../effects/assets/hoja-fibra-abajo.svg') var(--blend-shift, 0px) 0 / auto
    100% repeat-x;
  mask: url('../../effects/assets/hoja-fibra-abajo.svg') var(--blend-shift, 0px) 0 / auto 100%
    repeat-x;
}
.section__edge--bottom::after {
  -webkit-mask: url('../../effects/assets/hoja-sombra-abajo.svg') var(--blend-shift, 0px) 0 / auto
    100% repeat-x;
  mask: url('../../effects/assets/hoja-sombra-abajo.svg') var(--blend-shift, 0px) 0 / auto 100%
    repeat-x;
}
/* Línea fina por dentro del panel (como el filo de una tarjeta de papelería). */
.section--panel::after {
  content: '';
  position: absolute;
  inset: 0.4rem;
  border: var(--panel-border);
  border-radius: calc(var(--panel-radius) - 0.4rem);
  pointer-events: none;
}
.section--has-bg {
  overflow: hidden;
}
.section__bg {
  position: absolute;
  inset: 0;
  background-image: var(--section-bg-image);
  background-size: var(--section-bg-size, cover);
  background-repeat: var(--section-bg-repeat, no-repeat);
  background-position: center;
}
/*
 * Capas de imagen: la sección no lleva relleno (sus ventanas miden lo mismo que sus
 * franjas) y cada franja recorta su foto fija: al bajar, la siguiente franja pasa por
 * encima de la foto de la anterior.
 */
.section--has-layers {
  padding: 0;
}
.section--has-layers > .section__content {
  max-width: none;
}
.section__layers {
  position: absolute;
  inset: 0;
}
.section__layer {
  position: absolute;
  left: 0;
  right: 0;
  clip-path: inset(0);
}
.section__layer-photo {
  position: fixed;
  inset: 0;
  /* Un poco hacia arriba: en pantallas anchas, una foto vertical recortada al centro corta
     las caras. */
  background: 50% 25% / cover no-repeat;
}
/* "fijo": el fondo se queda quieto mientras el contenido pasa (sin background-attachment: fixed, que falla en iOS) */
.section--sticky-bg {
  clip-path: inset(0 round var(--panel-radius));
}
.section--sticky-bg:not(.section--panel) {
  clip-path: inset(0);
}
.section--sticky-bg .section__bg {
  position: fixed;
}
.section__tint,
.section__tint-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.section__sparkles {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.section__overlay {
  position: absolute;
  inset: 0;
  background: rgb(0 0 0 / var(--section-overlay, 0));
}
/*
 * El contenido es un contenedor ("section"): las secciones se miden con cqi contra su
 * propio ancho, no contra la pantalla. Así se ven igual en un celular que en media fila
 * de escritorio.
 */
.section__content {
  position: relative;
  container: section / inline-size;
  width: 100%;
  max-width: var(--section-content-width, var(--section-max-width));
  margin-inline: auto;
}
</style>
